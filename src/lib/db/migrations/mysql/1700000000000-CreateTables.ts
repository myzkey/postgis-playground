import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateTables1700000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create takeoff_points table
    await queryRunner.query(`
      CREATE TABLE takeoff_points (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        location POINT NOT NULL SRID 4326,
        latitude DOUBLE NULL,
        longitude DOUBLE NULL,
        SPATIAL INDEX(location)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Create no_fly_zones table
    await queryRunner.query(`
      CREATE TABLE no_fly_zones (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        area POLYGON NOT NULL SRID 4326,
        SPATIAL INDEX(area)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Create flight_routes table
    await queryRunner.query(`
      CREATE TABLE flight_routes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        path LINESTRING NOT NULL SRID 4326,
        SPATIAL INDEX(path)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS flight_routes`);
    await queryRunner.query(`DROP TABLE IF EXISTS no_fly_zones`);
    await queryRunner.query(`DROP TABLE IF EXISTS takeoff_points`);
  }
}
