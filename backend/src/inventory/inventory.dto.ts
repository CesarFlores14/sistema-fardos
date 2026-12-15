import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

export class CategoriaDto {
  @IsString() @MinLength(2) @MaxLength(80) nombre: string;
  @IsOptional() @IsString() @MaxLength(300) descripcion?: string;
}

export class DepositoDto {
  @IsString() @MinLength(2) @MaxLength(100) nombre: string;
  @IsOptional() @IsString() @MaxLength(250) direccion?: string;
}

export class CrearFardoDto {
  @IsOptional() @IsString() @Matches(/^[A-Z0-9-]{3,20}$/) codigo?: string;
  @Type(() => Number) @IsInt() @Min(1) categoriaId: number;
  @Type(() => Number) @IsInt() @Min(1) depositoId: number;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) costo: number;
  @IsDateString() fechaCompra: string;
}

export class EditarFardoDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) categoriaId?: number;
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) costo?: number;
  @IsOptional() @IsDateString() fechaCompra?: string;
}

export class CompraDto {
  @IsDateString() fecha: string;
  @Type(() => Number) @IsInt() @Min(1) categoriaId: number;
  @Type(() => Number) @IsInt() @Min(1) depositoId: number;
  @Type(() => Number) @IsInt() @Min(1) @Max(100) cantidad: number;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) costoUnitario: number;
}

export class VentaDto {
  @Type(() => Number) @IsInt() @Min(1) fardoId: number;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) precio: number;
  @IsDateString() fecha: string;
}

export class TransferenciaDto {
  @Type(() => Number) @IsInt() @Min(1) fardoId: number;
  @Type(() => Number) @IsInt() @Min(1) depositoDestinoId: number;
}

export class RangoDto {
  @IsOptional() @IsDateString() desde?: string;
  @IsOptional() @IsDateString() hasta?: string;
}

