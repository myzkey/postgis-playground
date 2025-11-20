import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { TakeoffPoint } from '../entities/mysql/TakeoffPoint';
import { NoFlyZone } from '../entities/mysql/NoFlyZone';
import { FlightRoute } from '../entities/mysql/FlightRoute';
import { CreateTables1700000000000 } from './migrations/mysql/1700000000000-CreateTables';
import { Create3DTables1700000000001 } from './migrations/mysql/1700000000001-Create3DTables';

export const MysqlDataSource = new DataSource({
  type: 'mysql',
  host: process.env.MYSQL_HOST || 'localhost',
  port: parseInt(process.env.MYSQL_PORT || '3308'),
  username: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || 'rootpassword',
  database: process.env.MYSQL_DATABASE || 'geodemo',
  synchronize: false,
  logging: true,
  entities: [TakeoffPoint, NoFlyZone, FlightRoute],
  migrations: [CreateTables1700000000000, Create3DTables1700000000001],
  subscribers: [],
  extra: {
    authPlugins: {
      mysql_native_password: () => () => Buffer.from(process.env.MYSQL_PASSWORD || 'rootpassword'),
    },
  },
});
