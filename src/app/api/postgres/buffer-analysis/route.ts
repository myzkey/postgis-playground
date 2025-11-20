import { NextRequest, NextResponse } from 'next/server';
import { getPostgresConnection } from '@/lib/db/postgres';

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

    const dataSource = await getPostgresConnection();

    // Get the point information
    const pointQuery = `
      SELECT
        id,
        name,
        latitude,
        longitude,
        ST_AsText(location::geometry) as location_wkt
      FROM takeoff_points
      WHERE id = $1
    `;
    const points = await dataSource.query(pointQuery, [pointId]);

    if (points.length === 0) {
      return NextResponse.json(
        { error: 'Point not found' },
        { status: 404 }
      );
    }

    const point = points[0];

    // Create buffer zone using geography type for accurate spherical calculation
    // ST_Buffer on geography type creates a true geodesic buffer
    const bufferQuery = `
      SELECT
        ST_AsText(ST_Buffer(location, $1)::geometry) as buffer_wkt,
        ST_Area(ST_Buffer(location, $1)) as buffer_area_sqm
      FROM takeoff_points
      WHERE id = $2
    `;
    const bufferResult = await dataSource.query(bufferQuery, [bufferDistance, pointId]);

    // Find intersections with no-fly zones and calculate overlap area
    const intersectionQuery = `
      SELECT
        nfz.id as zone_id,
        nfz.name as zone_name,
        ST_AsText(nfz.area::geometry) as zone_wkt,
        ST_Area(nfz.area) as zone_area_sqm,
        ST_AsText(
          ST_Intersection(
            ST_Buffer(tp.location, $1)::geometry,
            nfz.area::geometry
          )
        ) as intersection_wkt,
        ST_Area(
          ST_Intersection(
            ST_Buffer(tp.location, $1),
            nfz.area
          )
        ) as intersection_area_sqm,
        (ST_Area(
          ST_Intersection(
            ST_Buffer(tp.location, $1),
            nfz.area
          )
        ) / ST_Area(ST_Buffer(tp.location, $1))) * 100 as overlap_percentage
      FROM takeoff_points tp
      CROSS JOIN no_fly_zones nfz
      WHERE tp.id = $2
        AND ST_Intersects(
          ST_Buffer(tp.location, $1)::geometry,
          nfz.area::geometry
        )
    `;
    const intersections = await dataSource.query(intersectionQuery, [bufferDistance, pointId]);

    return NextResponse.json({
      success: true,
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
        areaSqm: Math.round(bufferResult[0].buffer_area_sqm * 100) / 100,
      },
      intersections: intersections.map((row: any) => ({
        zoneId: row.zone_id,
        zoneName: row.zone_name,
        zoneWkt: row.zone_wkt,
        zoneAreaSqm: Math.round(row.zone_area_sqm * 100) / 100,
        intersectionWkt: row.intersection_wkt,
        intersectionAreaSqm: Math.round(row.intersection_area_sqm * 100) / 100,
        overlapPercentage: Math.round(row.overlap_percentage * 100) / 100,
      })),
    });
  } catch (error) {
    console.error('PostgreSQL query error:', error);
    return NextResponse.json(
      { error: 'Database query failed', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
