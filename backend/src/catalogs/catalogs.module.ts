import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Categoria, Deposito, Fardo } from '../entities/entities';
import { CategoriasController, DepositosController } from './catalogs.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Categoria, Deposito, Fardo])],
  controllers: [CategoriasController, DepositosController],
})
export class CatalogsModule {}

