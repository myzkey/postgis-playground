import { PostgresDataSource } from './postgres-data-source';

let initialized = false;

export async function getPostgresConnection() {
  if (!initialized) {
    if (!PostgresDataSource.isInitialized) {
      await PostgresDataSource.initialize();
    }
    initialized = true;
  }
  return PostgresDataSource;
}

export async function closePostgresConnection() {
  if (PostgresDataSource.isInitialized) {
    await PostgresDataSource.destroy();
    initialized = false;
  }
}
