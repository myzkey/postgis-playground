import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('flight_routes')
export class FlightRoute {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({
    type: 'geography',
    spatialFeatureType: 'LineString',
    srid: 4326,
  })
  path!: string;
}
