import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Categoria, Deposito, Fardo, Usuario } from '../entities/entities';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { CategoriasController, DepositosController } from './catalogs.controller';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([Categoria, Deposito, Fardo, Usuario])],
  controllers: [CategoriasController, DepositosController],
  providers: [JwtAuthGuard, RolesGuard],
})
export class CatalogsModule {}
