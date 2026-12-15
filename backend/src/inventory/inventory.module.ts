import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Categoria, Compra, Deposito, Fardo, Movimiento, Usuario } from '../entities/entities';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';

@Module({
  imports: [TypeOrmModule.forFeature([Categoria, Compra, Deposito, Fardo, Movimiento, Usuario])],
  controllers: [InventoryController],
  providers: [InventoryService],
})
export class InventoryModule {}

