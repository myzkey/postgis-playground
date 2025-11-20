import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('no_fly_zones')
export class NoFlyZone {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({
    type: 'geography',
    spatialFeatureType: 'Polygon',
    srid: 4326,
  })
  area!: string;
}
