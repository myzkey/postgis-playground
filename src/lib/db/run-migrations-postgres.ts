import 'reflect-metadata';
import { PostgresDataSource } from './postgres-data-source';

async function runMigrations() {
  try {
    console.log('Initializing PostgreSQL connection...');
    await PostgresDataSource.initialize();

    console.log('Running PostgreSQL migrations...');
    await PostgresDataSource.runMigrations();

    console.log('Migrations completed successfully!');
    await PostgresDataSource.destroy();
    process.exit(0);
  } catch (error) {
    console.error('Error running migrations:', error);
    process.exit(1);
  }
}

runMigrations();
