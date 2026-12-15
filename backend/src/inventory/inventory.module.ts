import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Categoria, Compra, Deposito, Fardo, Movimiento, Usuario } from '../entities/entities';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([Categoria, Compra, Deposito, Fardo, Movimiento, Usuario])],
  controllers: [InventoryController],
  providers: [InventoryService, JwtAuthGuard, RolesGuard],
})
export class InventoryModule {}
