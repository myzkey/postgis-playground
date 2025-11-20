import { NextRequest, NextResponse } from 'next/server';
import { getMysqlConnection } from '@/lib/db/mysql';

export async function GET(request: NextRequest) {
  try {
    const dataSource = await getMysqlConnection();

    // Get all buildings with 3D information
    const buildingsQuery = `
      SELECT
        id,
        name,
        latitude,
        longitude,
        ground_elevation,
        height,
        top_elevation,
        ST_AsText(location) as location_wkt
      FROM buildings
      ORDER BY height DESC
    `;
    const buildings = await dataSource.query(buildingsQuery);

    // Get all flight paths (MySQL stores without Z coordinate in path)
    const flightPathsQuery = `
      SELECT
        id,
        name,
        min_altitude,
        max_altitude,
        description,
        ST_AsText(path) as path_wkt
      FROM flight_paths_3d
      ORDER BY id
    `;
    const flightPaths = await dataSource.query(flightPathsQuery);

    // Check for collisions (MySQL limitation: no native 3D functions)
    // We use 2D distance + manual altitude comparison
    // Note: ST_Distance_Sphere doesn't work with LINESTRING, so we use planar ST_Distance
    // This is another limitation of MySQL - cannot calculate spherical distance from line to point
    const collisionQuery = `
      SELECT
        fp.id as flight_path_id,
        fp.name as flight_path_name,
        fp.min_altitude,
        fp.max_altitude,
        b.id as building_id,
        b.name as building_name,
        b.ground_elevation,
        b.height,
        b.top_elevation,
        b.latitude,
        b.longitude,
        ST_Distance(
          fp.path,
          b.location
        ) * 111000 as horizontal_distance_m,
        CASE
          WHEN ST_Distance(fp.path, b.location) * 111000 < 50 THEN 1
          ELSE 0
        END as within_horizontal_range,
        CASE
          WHEN fp.min_altitude <= b.top_elevation AND fp.max_altitude >= b.ground_elevation THEN 1
          ELSE 0
        END as altitude_overlap,
        CASE
          WHEN ST_Distance(fp.path, b.location) * 111000 < 50
           AND fp.min_altitude <= b.top_elevation
           AND fp.max_altitude >= b.ground_elevation THEN 1
          ELSE 0
        END as collision_detected
      FROM flight_paths_3d fp
      CROSS JOIN buildings b
      WHERE ST_Distance(fp.path, b.location) * 111000 < 200
      ORDER BY fp.id, ST_Distance(fp.path, b.location)
    `;
    const collisions = await dataSource.query(collisionQuery);

    // Calculate approximate 3D distance using Pythagorean theorem
    // MySQL doesn't have ST_3DDistance, so we calculate manually:
    // 3D distance = sqrt(horizontal_distance² + vertical_distance²)
    const distances3D = collisions.map((c: any) => {
      const horizontalDist = c.horizontal_distance_m;

      // Calculate vertical distance from flight path to building top
      let verticalDist = 0;
      if (c.max_altitude < c.ground_elevation) {
        // Flight path is below building
        verticalDist = c.ground_elevation - c.max_altitude;
      } else if (c.min_altitude > c.top_elevation) {
        // Flight path is above building
        verticalDist = c.min_altitude - c.top_elevation;
      }
      // If flight path overlaps building altitude, vertical distance is 0

      const distance3D = Math.sqrt(horizontalDist * horizontalDist + verticalDist * verticalDist);
      const distance2D = horizontalDist;

      return {
        flightPathId: c.flight_path_id,
        flightPathName: c.flight_path_name,
        buildingId: c.building_id,
        buildingName: c.building_name,
        distance3D: Math.round(distance3D * 100) / 100,
        distance2D: Math.round(distance2D * 100) / 100,
        difference: Math.round((distance3D - distance2D) * 100) / 100,
        calculationMethod: '手動計算（ピタゴラスの定理）',
      };
    });

    return NextResponse.json({
      success: true,
      warning: 'MySQLはネイティブな3D空間関数をサポートしていません。3D距離は2D距離とピタゴラスの定理を使って近似計算しています。',
      buildings: buildings.map((b: any) => ({
        id: b.id,
        name: b.name,
        latitude: b.latitude,
        longitude: b.longitude,
        groundElevation: b.ground_elevation,
        height: b.height,
        topElevation: b.top_elevation,
        locationWkt: b.location_wkt,
      })),
      flightPaths: flightPaths.map((fp: any) => ({
        id: fp.id,
        name: fp.name,
        minAltitude: fp.min_altitude,
        maxAltitude: fp.max_altitude,
        description: fp.description,
        pathWkt: fp.path_wkt,
      })),
      collisions: collisions
        .filter((c: any) => c.collision_detected === 1)
        .map((c: any) => ({
          flightPathId: c.flight_path_id,
          flightPathName: c.flight_path_name,
          flightPathMinAltitude: c.min_altitude,
          flightPathMaxAltitude: c.max_altitude,
          buildingId: c.building_id,
          buildingName: c.building_name,
          buildingGroundElevation: c.ground_elevation,
          buildingHeight: c.height,
          buildingTopElevation: c.top_elevation,
          horizontalDistance: Math.round(c.horizontal_distance_m * 100) / 100,
          withinHorizontalRange: c.within_horizontal_range === 1,
          altitudeOverlap: c.altitude_overlap === 1,
          collisionDetected: c.collision_detected === 1,
        })),
      nearMisses: collisions
        .filter((c: any) => c.collision_detected === 0 && c.horizontal_distance_m < 100)
        .map((c: any) => ({
          flightPathId: c.flight_path_id,
          flightPathName: c.flight_path_name,
          buildingId: c.building_id,
          buildingName: c.building_name,
          horizontalDistance: Math.round(c.horizontal_distance_m * 100) / 100,
          withinHorizontalRange: c.within_horizontal_range === 1,
          altitudeOverlap: c.altitude_overlap === 1,
        })),
      distances3D: distances3D,
      mysqlLimitations: [
        'ST_3DDistance()なし - 3D距離は手動計算が必要',
        'ネイティブな3Dジオメトリサポートなし - Z座標は別カラムで保存',
        'ST_Distance_Sphere()はLINESTRINGで動作しない - POINTからPOINTのみ',
        '線と点の距離は平面のST_Distance()を使用（非常に不正確）',
        '3D空間関数が限定的 - 基本的な2D関数のみ利用可能',
        '3D距離はピタゴラスの定理を使って近似計算',
        'LineString経路にZ座標を直接保存できない',
        '本格的な3D空間分析にはPostGISが必須',
      ],
    });
  } catch (error) {
    console.error('MySQL 3D query error:', error);
    return NextResponse.json(
      { error: 'Database query failed', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
