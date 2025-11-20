import { MigrationInterface, QueryRunner } from 'typeorm';

export class Create3DTables1700000000001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create buildings table with 3D coordinates
    // Note: MySQL supports Z coordinate but with limited 3D spatial functions
    await queryRunner.query(`
      CREATE TABLE buildings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        location POINT NOT NULL SRID 4326,
        latitude DOUBLE NOT NULL,
        longitude DOUBLE NOT NULL,
        ground_elevation DOUBLE NOT NULL,
        height DOUBLE NOT NULL,
        top_elevation DOUBLE GENERATED ALWAYS AS (ground_elevation + height) STORED,
        SPATIAL INDEX(location)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Create flight_paths_3d table with 3D LineString
    await queryRunner.query(`
      CREATE TABLE flight_paths_3d (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        path LINESTRING NOT NULL SRID 4326,
        min_altitude DOUBLE NOT NULL,
        max_altitude DOUBLE NOT NULL,
        description TEXT,
        SPATIAL INDEX(path)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS flight_paths_3d`);
    await queryRunner.query(`DROP TABLE IF EXISTS buildings`);
  }
}
