import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Acceso, Usuario } from '../entities/entities';
import { AccessController } from './access.controller';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([Acceso, Usuario])],
  controllers: [AccessController],
  providers: [JwtAuthGuard, RolesGuard],
})
export class AccessModule {}
