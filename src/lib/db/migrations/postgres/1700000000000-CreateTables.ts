import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateTables1700000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create takeoff_points table
    await queryRunner.query(`
      CREATE TABLE takeoff_points (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        location GEOGRAPHY(Point, 4326) NOT NULL,
        latitude DOUBLE PRECISION NULL,
        longitude DOUBLE PRECISION NULL
      );
    `);

    // Create spatial index
    await queryRunner.query(`
      CREATE INDEX idx_takeoff_points_location ON takeoff_points USING GIST(location);
    `);

    // Create no_fly_zones table
    await queryRunner.query(`
      CREATE TABLE no_fly_zones (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        area GEOGRAPHY(Polygon, 4326) NOT NULL
      );
    `);

    // Create spatial index
    await queryRunner.query(`
      CREATE INDEX idx_no_fly_zones_area ON no_fly_zones USING GIST(area);
    `);

    // Create flight_routes table
    await queryRunner.query(`
      CREATE TABLE flight_routes (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        path GEOGRAPHY(LineString, 4326) NOT NULL
      );
    `);

    // Create spatial index
    await queryRunner.query(`
      CREATE INDEX idx_flight_routes_path ON flight_routes USING GIST(path);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS flight_routes`);
    await queryRunner.query(`DROP TABLE IF EXISTS no_fly_zones`);
    await queryRunner.query(`DROP TABLE IF EXISTS takeoff_points`);
  }
}
