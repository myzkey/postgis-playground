import { MysqlDataSource } from './mysql-data-source';

let initialized = false;

export async function getMysqlConnection() {
  if (!initialized) {
    if (!MysqlDataSource.isInitialized) {
      await MysqlDataSource.initialize();
    }
    initialized = true;
  }
  return MysqlDataSource;
}

export async function closeMysqlConnection() {
  if (MysqlDataSource.isInitialized) {
    await MysqlDataSource.destroy();
    initialized = false;
  }
}
