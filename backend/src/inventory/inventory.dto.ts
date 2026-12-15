import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

export class CategoriaDto {
  @ApiProperty({ description: 'Nombre único de la categoría de ropa.', example: 'Ropa de invierno', minLength: 2, maxLength: 80 })
  @IsString() @MinLength(2) @MaxLength(80) nombre: string;
  @ApiPropertyOptional({ description: 'Descripción de la categoría.', example: 'Prendas de abrigo', maxLength: 300 })
  @IsOptional() @IsString() @MaxLength(300) descripcion?: string;
}

export class DepositoDto {
  @ApiProperty({ description: 'Nombre único del depósito.', example: 'Depósito Central', minLength: 2, maxLength: 100 })
  @IsString() @MinLength(2) @MaxLength(100) nombre: string;
  @ApiPropertyOptional({ description: 'Dirección o referencia del depósito.', example: 'Av. Principal 123', maxLength: 250 })
  @IsOptional() @IsString() @MaxLength(250) direccion?: string;
}

export class CrearFardoDto {
  @ApiPropertyOptional({ description: 'Código único; si se omite, se genera automáticamente.', example: 'FAR-101', minLength: 3, maxLength: 20, pattern: '^[A-Z0-9-]{3,20}$' })
  @IsOptional() @IsString() @Matches(/^[A-Z0-9-]{3,20}$/) codigo?: string;
  @ApiProperty({ description: 'ID de una categoría activa.', example: 1, minimum: 1 })
  @Type(() => Number) @IsInt() @Min(1) categoriaId: number;
  @ApiProperty({ description: 'ID de un depósito activo.', example: 1, minimum: 1 })
  @Type(() => Number) @IsInt() @Min(1) depositoId: number;
  @ApiProperty({ description: 'Costo de adquisición en bolivianos.', example: 850.5, minimum: 0.01, maximum: 9999999999.99 })
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) costo: number;
  @ApiProperty({ description: 'Fecha de compra en formato AAAA-MM-DD; no puede ser futura.', example: '2026-12-01', format: 'date' })
  @IsDateString() fechaCompra: string;
}

export class EditarFardoDto {
  @ApiPropertyOptional({ description: 'ID de una categoría activa.', example: 1, minimum: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) categoriaId?: number;
  @ApiPropertyOptional({ description: 'Costo actualizado en bolivianos.', example: 900, minimum: 0.01, maximum: 9999999999.99 })
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) costo?: number;
  @ApiPropertyOptional({ description: 'Fecha de compra en formato AAAA-MM-DD; no puede ser futura.', example: '2026-12-01', format: 'date' })
  @IsOptional() @IsDateString() fechaCompra?: string;
}

export class CompraDto {
  @ApiProperty({ description: 'Fecha de compra en formato AAAA-MM-DD; no puede ser futura.', example: '2026-12-01', format: 'date' })
  @IsDateString() fecha: string;
  @ApiProperty({ description: 'ID de una categoría activa.', example: 1, minimum: 1 })
  @Type(() => Number) @IsInt() @Min(1) categoriaId: number;
  @ApiProperty({ description: 'ID de un depósito activo.', example: 1, minimum: 1 })
  @Type(() => Number) @IsInt() @Min(1) depositoId: number;
  @ApiProperty({ description: 'Cantidad de fardos incluidos en la compra.', example: 10, minimum: 1, maximum: 100 })
  @Type(() => Number) @IsInt() @Min(1) @Max(100) cantidad: number;
  @ApiProperty({ description: 'Costo por fardo en bolivianos.', example: 850.5, minimum: 0.01, maximum: 9999999999.99 })
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) costoUnitario: number;
}

export class VentaDto {
  @ApiProperty({ description: 'ID de un fardo activo y disponible.', example: 101, minimum: 1 })
  @Type(() => Number) @IsInt() @Min(1) fardoId: number;
  @ApiProperty({ description: 'Precio de venta en bolivianos.', example: 1200, minimum: 0.01, maximum: 9999999999.99 })
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) precio: number;
  @ApiProperty({ description: 'Fecha de venta en formato AAAA-MM-DD; no puede ser futura ni anterior a la compra.', example: '2026-12-15', format: 'date' })
  @IsDateString() fecha: string;
}

export class TransferenciaDto {
  @ApiProperty({ description: 'ID de un fardo activo y disponible.', example: 101, minimum: 1 })
  @Type(() => Number) @IsInt() @Min(1) fardoId: number;
  @ApiProperty({ description: 'ID del depósito activo al que se transferirá el fardo.', example: 2, minimum: 1 })
  @Type(() => Number) @IsInt() @Min(1) depositoDestinoId: number;
}

export class RangoDto {
  @ApiPropertyOptional({ description: 'Fecha inicial del rango en formato AAAA-MM-DD.', example: '2026-12-01', format: 'date' })
  @IsOptional() @IsDateString() desde?: string;
  @ApiPropertyOptional({ description: 'Fecha final del rango en formato AAAA-MM-DD.', example: '2026-12-15', format: 'date' })
  @IsOptional() @IsDateString() hasta?: string;
}
