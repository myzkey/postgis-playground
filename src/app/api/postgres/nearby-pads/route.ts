import { NextRequest, NextResponse } from 'next/server';
import { getPostgresConnection } from '@/lib/db/postgres';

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

    const dataSource = await getPostgresConnection();

    // Using ST_DWithin with geography type for accurate distance calculation
    // ST_DWithin is more efficient than ST_Distance for range queries
    // Geography type automatically uses spheroid calculations
    const query = `
      SELECT
        id,
        name,
        latitude,
        longitude,
        ST_Distance(
          location,
          ST_GeographyFromText('SRID=4326;POINT($1 $2)')
        ) as distance
      FROM takeoff_points
      WHERE ST_DWithin(
        location,
        ST_GeographyFromText('SRID=4326;POINT($1 $2)'),
        $3
      )
      ORDER BY distance ASC
    `;

    const results = await dataSource.query(query, [lon, lat, radius]);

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
    console.error('PostgreSQL query error:', error);
    return NextResponse.json(
      { error: 'Database query failed', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
