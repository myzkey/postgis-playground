import { NextRequest, NextResponse } from 'next/server';
import { getMysqlConnection } from '@/lib/db/mysql';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const lat = parseFloat(searchParams.get('lat') || '35.681236');
    const lon = parseFloat(searchParams.get('lon') || '139.767125');
    const radius = parseFloat(searchParams.get('radius') || '1000');

    if (isNaN(lat) || isNaN(lon) || isNaN(radius)) {
      return NextResponse.json(
        { error: 'Invalid parameters. lat, lon, and radius must be numbers.' },
        { status: 400 }
      );
    }

    const dataSource = await getMysqlConnection();

    // Using ST_Distance_Sphere to calculate distance in meters
    // ST_Distance_Sphere uses the spherical law of cosines
    // Note: MySQL SRID 4326 uses POINT(latitude, longitude) order in this implementation
    const query = `
      SELECT
        id,
        name,
        latitude,
        longitude,
        ST_Distance_Sphere(
          location,
          ST_GeomFromText('POINT(? ?)', 4326)
        ) as distance
      FROM takeoff_points
      WHERE ST_Distance_Sphere(
        location,
        ST_GeomFromText('POINT(? ?)', 4326)
      ) <= ?
      ORDER BY distance ASC
    `;

    const results = await dataSource.query(query, [lat, lon, lat, lon, radius]);

    return NextResponse.json({
      success: true,
      center: { lat, lon },
      radius,
      count: results.length,
      results: results.map((row: any) => ({
        id: row.id,
        name: row.name,
        latitude: row.latitude,
        longitude: row.longitude,
        distance: Math.round(row.distance * 100) / 100, // Round to 2 decimal places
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
