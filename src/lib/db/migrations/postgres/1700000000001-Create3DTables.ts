import { MigrationInterface, QueryRunner } from 'typeorm';

export class Create3DTables1700000000001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create buildings table with 3D coordinates
    await queryRunner.query(`
      CREATE TABLE buildings (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        location GEOGRAPHY(PointZ, 4326) NOT NULL,
        latitude DOUBLE PRECISION NOT NULL,
        longitude DOUBLE PRECISION NOT NULL,
        ground_elevation DOUBLE PRECISION NOT NULL,
        height DOUBLE PRECISION NOT NULL,
        top_elevation DOUBLE PRECISION GENERATED ALWAYS AS (ground_elevation + height) STORED
      );
    `);

    // Create spatial index
    await queryRunner.query(`
      CREATE INDEX idx_buildings_location ON buildings USING GIST(location);
    `);

    // Create flight_paths_3d table with 3D LineString
    await queryRunner.query(`
      CREATE TABLE flight_paths_3d (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        path GEOGRAPHY(LineStringZ, 4326) NOT NULL,
        min_altitude DOUBLE PRECISION NOT NULL,
        max_altitude DOUBLE PRECISION NOT NULL,
        description TEXT
      );
    `);

    // Create spatial index
    await queryRunner.query(`
      CREATE INDEX idx_flight_paths_3d_path ON flight_paths_3d USING GIST(path);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS flight_paths_3d`);
    await queryRunner.query(`DROP TABLE IF EXISTS buildings`);
  }
}
