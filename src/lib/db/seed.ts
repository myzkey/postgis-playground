import 'reflect-metadata';
import { MysqlDataSource } from './mysql-data-source';
import { PostgresDataSource } from './postgres-data-source';

async function seedMySQL() {
  console.log('Seeding MySQL database...');

  if (!MysqlDataSource.isInitialized) {
    await MysqlDataSource.initialize();
  }

  const queryRunner = MysqlDataSource.createQueryRunner();

  try {
    // Clear existing data
    await queryRunner.query('DELETE FROM flight_paths_3d');
    await queryRunner.query('DELETE FROM buildings');
    await queryRunner.query('DELETE FROM flight_routes');
    await queryRunner.query('DELETE FROM no_fly_zones');
    await queryRunner.query('DELETE FROM takeoff_points');

    // Insert takeoff points (Tokyo Station area)
    // Tokyo Station: 35.681236, 139.767125
    // Nearby point 1: 35.685, 139.770
    // Nearby point 2: 35.678, 139.765
    await queryRunner.query(`
      INSERT INTO takeoff_points (name, location, latitude, longitude) VALUES
      ('東京駅離着陸地点', ST_GeomFromText('POINT(35.681236 139.767125)', 4326), 35.681236, 139.767125),
      ('丸の内離着陸地点', ST_GeomFromText('POINT(35.685 139.770)', 4326), 35.685, 139.770),
      ('八重洲離着陸地点', ST_GeomFromText('POINT(35.678 139.765)', 4326), 35.678, 139.765)
    `);

    // Insert no-fly zone (Imperial Palace area)
    // Approximate polygon around Imperial Palace
    await queryRunner.query(`
      INSERT INTO no_fly_zones (name, area) VALUES
      ('皇居周辺禁止空域', ST_GeomFromText('POLYGON((
        35.6852 139.7513,
        35.6762 139.7513,
        35.6762 139.7632,
        35.6852 139.7632,
        35.6852 139.7513
      ))', 4326))
    `);

    // Insert flight routes
    // Route going north from Tokyo Station
    await queryRunner.query(`
      INSERT INTO flight_routes (name, path) VALUES
      ('東京駅北ルート', ST_GeomFromText('LINESTRING(
        35.681236 139.767125,
        35.690 139.767,
        35.700 139.768
      )', 4326)),
      ('東京駅西ルート（禁止空域通過）', ST_GeomFromText('LINESTRING(
        35.681236 139.767125,
        35.680 139.757,
        35.678 139.750
      )', 4326))
    `);

    // Insert 3D buildings (Tokyo Station area buildings with heights)
    await queryRunner.query(`
      INSERT INTO buildings (name, location, latitude, longitude, ground_elevation, height) VALUES
      ('東京駅', ST_GeomFromText('POINT(35.681236 139.767125)', 4326), 35.681236, 139.767125, 0, 50),
      ('丸ビル', ST_GeomFromText('POINT(35.6812 139.7641)', 4326), 35.6812, 139.7641, 0, 180),
      ('新丸ビル', ST_GeomFromText('POINT(35.6826 139.7645)', 4326), 35.6826, 139.7645, 0, 198),
      ('グラントウキョウサウスタワー', ST_GeomFromText('POINT(35.6805 139.7667)', 4326), 35.6805, 139.7667, 0, 205)
    `);

    // Insert 3D flight paths with elevation data (stored as 2D with separate altitude columns for MySQL)
    await queryRunner.query(`
      INSERT INTO flight_paths_3d (name, path, min_altitude, max_altitude, description) VALUES
      ('東京駅低高度ルート', ST_GeomFromText('LINESTRING(
        35.681236 139.767125,
        35.690 139.767,
        35.700 139.768
      )', 4326), 50, 100, '建物を避ける低高度飛行ルート'),
      ('東京駅高高度ルート（建物衝突リスク）', ST_GeomFromText('LINESTRING(
        35.681236 139.767125,
        35.6815 139.765,
        35.6818 139.763
      )', 4326), 150, 200, '高層ビルと交差する可能性のある高高度ルート')
    `);

    console.log('MySQL database seeded successfully!');
  } finally {
    await queryRunner.release();
  }
}

async function seedPostgreSQL() {
  console.log('Seeding PostgreSQL database...');

  if (!PostgresDataSource.isInitialized) {
    await PostgresDataSource.initialize();
  }

  const queryRunner = PostgresDataSource.createQueryRunner();

  try {
    // Clear existing data
    await queryRunner.query('DELETE FROM flight_paths_3d');
    await queryRunner.query('DELETE FROM buildings');
    await queryRunner.query('DELETE FROM flight_routes');
    await queryRunner.query('DELETE FROM no_fly_zones');
    await queryRunner.query('DELETE FROM takeoff_points');

    // Insert takeoff points (Tokyo Station area)
    await queryRunner.query(`
      INSERT INTO takeoff_points (name, location, latitude, longitude) VALUES
      ('東京駅離着陸地点', ST_GeographyFromText('SRID=4326;POINT(139.767125 35.681236)'), 35.681236, 139.767125),
      ('丸の内離着陸地点', ST_GeographyFromText('SRID=4326;POINT(139.770 35.685)'), 35.685, 139.770),
      ('八重洲離着陸地点', ST_GeographyFromText('SRID=4326;POINT(139.765 35.678)'), 35.678, 139.765)
    `);

    // Insert no-fly zone (Imperial Palace area)
    await queryRunner.query(`
      INSERT INTO no_fly_zones (name, area) VALUES
      ('皇居周辺禁止空域', ST_GeographyFromText('SRID=4326;POLYGON((
        139.7513 35.6852,
        139.7513 35.6762,
        139.7632 35.6762,
        139.7632 35.6852,
        139.7513 35.6852
      ))'))
    `);

    // Insert flight routes
    await queryRunner.query(`
      INSERT INTO flight_routes (name, path) VALUES
      ('東京駅北ルート', ST_GeographyFromText('SRID=4326;LINESTRING(
        139.767125 35.681236,
        139.767 35.690,
        139.768 35.700
      )')),
      ('東京駅西ルート（禁止空域通過）', ST_GeographyFromText('SRID=4326;LINESTRING(
        139.767125 35.681236,
        139.757 35.680,
        139.750 35.678
      )'))
    `);

    // Insert 3D buildings (Tokyo Station area buildings with heights and Z coordinates)
    await queryRunner.query(`
      INSERT INTO buildings (name, location, latitude, longitude, ground_elevation, height) VALUES
      ('東京駅', ST_GeographyFromText('SRID=4326;POINT Z(139.767125 35.681236 0)'), 35.681236, 139.767125, 0, 50),
      ('丸ビル', ST_GeographyFromText('SRID=4326;POINT Z(139.7641 35.6812 0)'), 35.6812, 139.7641, 0, 180),
      ('新丸ビル', ST_GeographyFromText('SRID=4326;POINT Z(139.7645 35.6826 0)'), 35.6826, 139.7645, 0, 198),
      ('グラントウキョウサウスタワー', ST_GeographyFromText('SRID=4326;POINT Z(139.7667 35.6805 0)'), 35.6805, 139.7667, 0, 205)
    `);

    // Insert 3D flight paths with actual Z coordinates
    await queryRunner.query(`
      INSERT INTO flight_paths_3d (name, path, min_altitude, max_altitude, description) VALUES
      ('東京駅低高度ルート', ST_GeographyFromText('SRID=4326;LINESTRING Z(
        139.767125 35.681236 50,
        139.767 35.690 75,
        139.768 35.700 100
      )'), 50, 100, '建物を避ける低高度飛行ルート'),
      ('東京駅高高度ルート（建物衝突リスク）', ST_GeographyFromText('SRID=4326;LINESTRING Z(
        139.767125 35.681236 150,
        139.765 35.6815 175,
        139.763 35.6818 200
      )'), 150, 200, '高層ビルと交差する可能性のある高高度ルート')
    `);

    console.log('PostgreSQL database seeded successfully!');
  } finally {
    await queryRunner.release();
  }
}

async function main() {
  try {
    await seedMySQL();
    await MysqlDataSource.destroy();

    await seedPostgreSQL();
    await PostgresDataSource.destroy();

    console.log('\nAll databases seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding databases:', error);
    process.exit(1);
  }
}

main();
