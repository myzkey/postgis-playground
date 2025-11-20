import { NextRequest, NextResponse } from 'next/server';
import { getMysqlConnection } from '@/lib/db/mysql';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const pointId = parseInt(searchParams.get('pointId') || '1');
    const bufferDistance = parseFloat(searchParams.get('distance') || '500');

    if (isNaN(pointId) || isNaN(bufferDistance)) {
      return NextResponse.json(
        { error: 'Invalid parameters' },
        { status: 400 }
      );
    }

    const dataSource = await getMysqlConnection();

    // Get the point information
    const pointQuery = `
      SELECT
        id,
        name,
        latitude,
        longitude,
        ST_AsText(location) as location_wkt
      FROM takeoff_points
      WHERE id = ?
    `;
    const points = await dataSource.query(pointQuery, [pointId]);

    if (points.length === 0) {
      return NextResponse.json(
        { error: 'Point not found' },
        { status: 404 }
      );
    }

    const point = points[0];

    // MySQL's ST_Buffer works with geometry (planar coordinates)
    // Converting meters to approximate degrees (very rough approximation)
    // At Tokyo latitude (~35°), 1 degree ≈ 111km for latitude, ~91km for longitude
    // This is inherently inaccurate and demonstrates MySQL's limitation
    const latDegrees = bufferDistance / 111000; // rough conversion
    const lonDegrees = bufferDistance / (111000 * Math.cos((point.latitude * Math.PI) / 180));

    console.log('Buffer calculation:', { bufferDistance, latDegrees, lonDegrees, latitude: point.latitude });

    // Create buffer using geometry type (planar calculation - INACCURATE)
    const bufferQuery = `
      SELECT
        ST_AsText(ST_Buffer(location, ?)) as buffer_wkt,
        ST_Area(ST_Buffer(location, ?)) as buffer_area_degrees_sq
      FROM takeoff_points
      WHERE id = ?
    `;
    const bufferResult = await dataSource.query(bufferQuery, [latDegrees, latDegrees, pointId]);

    // Try to find intersections (using planar geometry - INACCURATE)
    const intersectionQuery = `
      SELECT
        nfz.id as zone_id,
        nfz.name as zone_name,
        ST_AsText(nfz.area) as zone_wkt,
        ST_Area(nfz.area) as zone_area_degrees_sq,
        CASE
          WHEN ST_Intersects(
            ST_Buffer(tp.location, ?),
            nfz.area
          ) THEN ST_AsText(
            ST_Intersection(
              ST_Buffer(tp.location, ?),
              nfz.area
            )
          )
          ELSE NULL
        END as intersection_wkt,
        CASE
          WHEN ST_Intersects(
            ST_Buffer(tp.location, ?),
            nfz.area
          ) THEN ST_Area(
            ST_Intersection(
              ST_Buffer(tp.location, ?),
              nfz.area
            )
          )
          ELSE NULL
        END as intersection_area_degrees_sq
      FROM takeoff_points tp
      CROSS JOIN no_fly_zones nfz
      WHERE tp.id = ?
        AND ST_Intersects(
          ST_Buffer(tp.location, ?),
          nfz.area
        )
    `;
    const intersections = await dataSource.query(intersectionQuery, [
      latDegrees, latDegrees, latDegrees, latDegrees, pointId, latDegrees
    ]);

    // Convert area from degrees² to approximate m² (VERY INACCURATE)
    // This is a rough approximation and demonstrates the limitation
    const degreeSqToMeterSq = (111000 * Math.cos((point.latitude * Math.PI) / 180)) * 111000;

    return NextResponse.json({
      success: true,
      warning: 'MySQLは平面ジオメトリ計算を使用しているため、地理座標での計算精度が低くなります',
      point: {
        id: point.id,
        name: point.name,
        latitude: point.latitude,
        longitude: point.longitude,
        locationWkt: point.location_wkt,
      },
      buffer: {
        distance: bufferDistance,
        wkt: bufferResult[0].buffer_wkt,
        areaDegreesSquared: bufferResult[0].buffer_area_degrees_sq,
        areaSqmApproximate: Math.round(bufferResult[0].buffer_area_degrees_sq * degreeSqToMeterSq),
        accuracyWarning: 'Area calculated using planar geometry - significantly inaccurate for real-world use',
      },
      intersections: intersections.map((row: any) => ({
        zoneId: row.zone_id,
        zoneName: row.zone_name,
        zoneWkt: row.zone_wkt,
        zoneAreaDegreesSquared: row.zone_area_degrees_sq,
        zoneAreaSqmApproximate: Math.round(row.zone_area_degrees_sq * degreeSqToMeterSq),
        intersectionWkt: row.intersection_wkt,
        intersectionAreaDegreesSquared: row.intersection_area_degrees_sq,
        intersectionAreaSqmApproximate: row.intersection_area_degrees_sq
          ? Math.round(row.intersection_area_degrees_sq * degreeSqToMeterSq)
          : 0,
        overlapPercentageApproximate: row.intersection_area_degrees_sq
          ? Math.round((row.intersection_area_degrees_sq / bufferResult[0].buffer_area_degrees_sq) * 10000) / 100
          : 0,
        accuracyWarning: 'Calculated using planar geometry - not suitable for production use',
      })),
    });
  } catch (error) {
    console.error('MySQL query error:', error);
    return NextResponse.json(
      { error: 'Database query failed', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
