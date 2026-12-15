import 'reflect-metadata';
import 'dotenv/config';
import { DataSource } from 'typeorm';
import { ENTITIES } from '../entities/entities';

const url = process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL no está configurada.');

export default new DataSource({
  type: 'postgres',
  url,
  entities: ENTITIES,
  migrations: [__dirname + '/migrations/*{.js,.ts}'],
  synchronize: false,
  ssl: url.includes('sslmode=require') ? { rejectUnauthorized: false } : false,
});

