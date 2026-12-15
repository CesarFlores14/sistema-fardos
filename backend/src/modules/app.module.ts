import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { AccessModule } from '../access/access.module';
import { CatalogsModule } from '../catalogs/catalogs.module';
import { HealthController } from './health.controller';
import { typeOrmOptions } from '../database/typeorm.options';
import { InventoryModule } from '../inventory/inventory.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), TypeOrmModule.forRootAsync({ useFactory: typeOrmOptions }), AuthModule, CatalogsModule, InventoryModule, AccessModule],
  controllers: [HealthController],
})
export class AppModule {}

