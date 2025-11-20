import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { TakeoffPoint } from '../entities/postgres/TakeoffPoint';
import { NoFlyZone } from '../entities/postgres/NoFlyZone';
import { FlightRoute } from '../entities/postgres/FlightRoute';
import { CreateTables1700000000000 } from './migrations/postgres/1700000000000-CreateTables';
import { Create3DTables1700000000001 } from './migrations/postgres/1700000000001-Create3DTables';

export const PostgresDataSource = new DataSource({
  type: 'postgres',
  host: process.env.POSTGRES_HOST || 'localhost',
  port: parseInt(process.env.POSTGRES_PORT || '5432'),
  username: process.env.POSTGRES_USER || 'postgres',
  password: process.env.POSTGRES_PASSWORD || 'postgrespassword',
  database: process.env.POSTGRES_DATABASE || 'geodemo',
  synchronize: false,
  logging: true,
  entities: [TakeoffPoint, NoFlyZone, FlightRoute],
  migrations: [CreateTables1700000000000, Create3DTables1700000000001],
  subscribers: [],
});
