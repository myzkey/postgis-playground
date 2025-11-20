import { NextResponse } from 'next/server';
import { getMysqlConnection } from '@/lib/db/mysql';

export async function GET() {
  try {
    const dataSource = await getMysqlConnection();

    // Using ST_Intersects to check if flight routes intersect with no-fly zones
    // MySQL also supports spatial intersection analysis
    const query = `
      SELECT
        fr.id,
        fr.name as route_name,
        nfz.name as no_fly_zone_name,
        ST_AsText(fr.path) as route_wkt,
        ST_AsText(nfz.area) as zone_wkt
      FROM flight_routes fr
      CROSS JOIN no_fly_zones nfz
      WHERE ST_Intersects(fr.path, nfz.area)
      ORDER BY fr.id
    `;

    const results = await dataSource.query(query);

    // Also get all routes for comparison
    const allRoutesQuery = `
      SELECT id, name, ST_AsText(path) as path_wkt
      FROM flight_routes
      ORDER BY id
    `;
    const allRoutes = await dataSource.query(allRoutesQuery);

    return NextResponse.json({
      success: true,
      totalRoutes: allRoutes.length,
      intersectingCount: results.length,
      allRoutes: allRoutes.map((row: any) => ({
        id: row.id,
        name: row.name,
        pathWkt: row.path_wkt,
      })),
      intersections: results.map((row: any) => ({
        routeId: row.id,
        routeName: row.route_name,
        noFlyZoneName: row.no_fly_zone_name,
        routeWkt: row.route_wkt,
        zoneWkt: row.zone_wkt,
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
