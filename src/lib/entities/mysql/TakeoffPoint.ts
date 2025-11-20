import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('takeoff_points')
export class TakeoffPoint {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({
    type: 'point',
    srid: 4326,
    transformer: {
      to: (value: { lat: number; lon: number }) => {
        if (!value) return null;
        return `POINT(${value.lon} ${value.lat})`;
      },
      from: (value: any) => {
        if (!value) return null;
        // MySQL returns buffer, we need to parse it
        if (Buffer.isBuffer(value)) {
          // Parse WKB (Well-Known Binary) format
          // For simplicity, we'll handle this in queries
          return value;
        }
        return value;
      },
    },
  })
  location!: any;

  @Column({ type: 'double', nullable: true })
  latitude?: number;

  @Column({ type: 'double', nullable: true })
  longitude?: number;
}
