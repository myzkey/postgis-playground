import { NextRequest, NextResponse } from 'next/server';
import { getPostgresConnection } from '@/lib/db/postgres';

export async function GET(request: NextRequest) {
  try {
    const dataSource = await getPostgresConnection();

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
        ST_AsText(location::geometry) as location_wkt,
        ST_Z(location::geometry) as elevation_z
      FROM buildings
      ORDER BY height DESC
    `;
    const buildings = await dataSource.query(buildingsQuery);

    // Get all 3D flight paths
    const flightPathsQuery = `
      SELECT
        id,
        name,
        min_altitude,
        max_altitude,
        description,
        ST_AsText(path::geometry) as path_wkt
      FROM flight_paths_3d
      ORDER BY id
    `;
    const flightPaths = await dataSource.query(flightPathsQuery);

    // Check for 3D collisions between flight paths and buildings
    // A collision occurs when the flight path passes through a building's volume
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
        ST_Distance(fp.path, b.location) as horizontal_distance_m,
        CASE
          WHEN ST_Distance(fp.path, b.location) < 50 THEN true
          ELSE false
        END as within_horizontal_range,
        CASE
          WHEN fp.min_altitude <= b.top_elevation AND fp.max_altitude >= b.ground_elevation THEN true
          ELSE false
        END as altitude_overlap,
        CASE
          WHEN ST_Distance(fp.path, b.location) < 50
           AND fp.min_altitude <= b.top_elevation
           AND fp.max_altitude >= b.ground_elevation THEN true
          ELSE false
        END as collision_detected
      FROM flight_paths_3d fp
      CROSS JOIN buildings b
      WHERE ST_Distance(fp.path, b.location) < 200
      ORDER BY fp.id, ST_Distance(fp.path, b.location)
    `;
    const collisions = await dataSource.query(collisionQuery);

    // Get 3D distances using ST_3DDistance
    const distance3DQuery = `
      SELECT
        fp.id as flight_path_id,
        fp.name as flight_path_name,
        b.id as building_id,
        b.name as building_name,
        ST_3DDistance(
          ST_Force3D(fp.path::geometry),
          ST_SetSRID(ST_MakePoint(b.longitude, b.latitude, b.top_elevation), 4326)
        ) as distance_3d_m,
        ST_Distance(fp.path, b.location) as distance_2d_m
      FROM flight_paths_3d fp
      CROSS JOIN buildings b
      WHERE ST_Distance(fp.path, b.location) < 200
      ORDER BY fp.id, distance_3d_m
    `;
    const distances3D = await dataSource.query(distance3DQuery);

    return NextResponse.json({
      success: true,
      buildings: buildings.map((b: any) => ({
        id: b.id,
        name: b.name,
        latitude: b.latitude,
        longitude: b.longitude,
        groundElevation: b.ground_elevation,
        height: b.height,
        topElevation: b.top_elevation,
        locationWkt: b.location_wkt,
        elevationZ: b.elevation_z,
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
        .filter((c: any) => c.collision_detected)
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
          withinHorizontalRange: c.within_horizontal_range,
          altitudeOverlap: c.altitude_overlap,
          collisionDetected: c.collision_detected,
        })),
      nearMisses: collisions
        .filter((c: any) => !c.collision_detected && c.horizontal_distance_m < 100)
        .map((c: any) => ({
          flightPathId: c.flight_path_id,
          flightPathName: c.flight_path_name,
          buildingId: c.building_id,
          buildingName: c.building_name,
          horizontalDistance: Math.round(c.horizontal_distance_m * 100) / 100,
          withinHorizontalRange: c.within_horizontal_range,
          altitudeOverlap: c.altitude_overlap,
        })),
      distances3D: distances3D.map((d: any) => ({
        flightPathId: d.flight_path_id,
        flightPathName: d.flight_path_name,
        buildingId: d.building_id,
        buildingName: d.building_name,
        distance3D: Math.round(d.distance_3d_m * 100) / 100,
        distance2D: Math.round(d.distance_2d_m * 100) / 100,
        difference: Math.round((d.distance_3d_m - d.distance_2d_m) * 100) / 100,
      })),
      postgisFeatures: [
        'ST_3DDistance() - 高度を考慮した真の3D距離計算',
        'Geography PointZ - 高度データを含む3D座標を保存',
        'Geography LineStringZ - 各ポイントの高度を含む3D経路を保存',
        '3D空間分析 - 高度の重なりを考慮した衝突検出',
        '飛行安全のための正確な垂直分離分析',
      ],
    });
  } catch (error) {
    console.error('PostgreSQL 3D query error:', error);
    return NextResponse.json(
      { error: 'Database query failed', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
