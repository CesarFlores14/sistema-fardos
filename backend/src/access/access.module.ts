import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Acceso } from '../entities/entities';
import { AccessController } from './access.controller';

@Module({ imports: [TypeOrmModule.forFeature([Acceso])], controllers: [AccessController] })
export class AccessModule {}

