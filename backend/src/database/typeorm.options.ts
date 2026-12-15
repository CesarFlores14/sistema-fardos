import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ENTITIES } from '../entities/entities';

export function typeOrmOptions(): TypeOrmModuleOptions {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL no está configurada.');
  return {
    type: 'postgres',
    url,
    entities: ENTITIES,
    synchronize: false,
    migrationsRun: false,
    retryAttempts: 5,
    retryDelay: 3000,
    ssl: url.includes('sslmode=require') ? { rejectUnauthorized: false } : false,
  };
}

