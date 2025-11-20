import 'reflect-metadata';
import { MysqlDataSource } from './mysql-data-source';

async function runMigrations() {
  try {
    console.log('Initializing MySQL connection...');
    await MysqlDataSource.initialize();

    console.log('Running MySQL migrations...');
    await MysqlDataSource.runMigrations();

    console.log('Migrations completed successfully!');
    await MysqlDataSource.destroy();
    process.exit(0);
  } catch (error) {
    console.error('Error running migrations:', error);
    process.exit(1);
  }
}

runMigrations();
