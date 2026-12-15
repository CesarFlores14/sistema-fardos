import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1797289592005 implements MigrationInterface {
    name = 'InitialSchema1797289592005'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."usuarios_rol_enum" AS ENUM('administrador', 'empleado')`);
        await queryRunner.query(`CREATE TABLE "usuarios" ("id" SERIAL NOT NULL, "nombre" character varying(120) NOT NULL, "usuario" character varying(20) NOT NULL, "correo" character varying(254) NOT NULL, "password_hash" character varying(255) NOT NULL, "rol" "public"."usuarios_rol_enum" NOT NULL DEFAULT 'empleado', "activo" boolean NOT NULL DEFAULT true, "intentos_fallidos" integer NOT NULL DEFAULT '0', "bloqueado_hasta" TIMESTAMP WITH TIME ZONE, "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "actualizado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_d7281c63c176e152e4c531594a8" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_0790a401b9d234fa921e9aa177" ON "usuarios" ("usuario") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_63665765c1a778a770c9bd585d" ON "usuarios" ("correo") `);
        await queryRunner.query(`CREATE TABLE "categorias" ("id" SERIAL NOT NULL, "nombre" character varying(80) NOT NULL, "descripcion" character varying(300) NOT NULL DEFAULT '', "activo" boolean NOT NULL DEFAULT true, "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_3886a26251605c571c6b4f861fe" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_ccdf6cd1a34ea90a7233325063" ON "categorias" ("nombre") `);
        await queryRunner.query(`CREATE TABLE "depositos" ("id" SERIAL NOT NULL, "nombre" character varying(100) NOT NULL, "direccion" character varying(250) NOT NULL DEFAULT '', "activo" boolean NOT NULL DEFAULT true, "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_89a002afddf6f6a464c54f6d3cd" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_0c7287e2f695579246f9e4809d" ON "depositos" ("nombre") `);
        await queryRunner.query(`CREATE TABLE "compras" ("id" SERIAL NOT NULL, "fecha" date NOT NULL, "cantidad" integer NOT NULL, "costo_unitario" numeric(12,2) NOT NULL, "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "categoria_id" integer NOT NULL, "deposito_id" integer NOT NULL, "registrado_por_id" integer NOT NULL, CONSTRAINT "PK_63037d5249eefe140e3587ff6f2" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."fardos_estado_enum" AS ENUM('disponible', 'vendido')`);
        await queryRunner.query(`CREATE TABLE "fardos" ("id" SERIAL NOT NULL, "codigo" character varying(32) NOT NULL, "costo" numeric(12,2) NOT NULL, "fecha_compra" date NOT NULL, "estado" "public"."fardos_estado_enum" NOT NULL DEFAULT 'disponible', "precio_venta" numeric(12,2), "fecha_venta" date, "activo" boolean NOT NULL DEFAULT true, "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "categoria_id" integer NOT NULL, "deposito_id" integer NOT NULL, "compra_id" integer, "vendido_por_id" integer, CONSTRAINT "PK_7a4c6492e49f006ef83fda2f69a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_4cabac373b298e5b48f52bd0e6" ON "fardos" ("codigo") `);
        await queryRunner.query(`CREATE INDEX "idx_fardos_activo_estado_deposito" ON "fardos" ("activo", "estado", "deposito_id") `);
        await queryRunner.query(`CREATE TYPE "public"."movimientos_tipo_enum" AS ENUM('entrada', 'salida', 'transferencia')`);
        await queryRunner.query(`CREATE TABLE "movimientos" ("id" SERIAL NOT NULL, "fecha" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "tipo" "public"."movimientos_tipo_enum" NOT NULL, "origen" character varying(120) NOT NULL, "destino" character varying(120) NOT NULL, "fardo_id" integer NOT NULL, "usuario_id" integer NOT NULL, "deposito_id" integer, CONSTRAINT "PK_519702aa97def3e7c1b6cc5e2f9" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_movimientos_fecha" ON "movimientos" ("fecha") `);
        await queryRunner.query(`CREATE TYPE "public"."accesos_evento_enum" AS ENUM('ingreso', 'salida', 'intento fallido')`);
        await queryRunner.query(`CREATE TABLE "accesos" ("id" SERIAL NOT NULL, "nombre_usuario" character varying(120) NOT NULL, "evento" "public"."accesos_evento_enum" NOT NULL, "ip" character varying(64) NOT NULL, "navegador" character varying(300) NOT NULL, "fecha" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "usuario_id" integer, CONSTRAINT "PK_75b1bfc93410af04429a40bb30f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_accesos_usuario_fecha" ON "accesos" ("usuario_id", "fecha") `);
        await queryRunner.query(`CREATE TABLE "restablecimientos_contrasena" ("id" SERIAL NOT NULL, "token_hash" character varying(128) NOT NULL, "expira_en" TIMESTAMP WITH TIME ZONE NOT NULL, "usado_en" TIMESTAMP WITH TIME ZONE, "usuario_id" integer NOT NULL, CONSTRAINT "PK_2f9fcb619161b149e0c64877128" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_4a5e6cfbdbc812a792643a9f44" ON "restablecimientos_contrasena" ("token_hash") `);
        await queryRunner.query(`ALTER TABLE "compras" ADD CONSTRAINT "FK_ca9eaba8563202a8d8b9aba433d" FOREIGN KEY ("categoria_id") REFERENCES "categorias"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "compras" ADD CONSTRAINT "FK_e46350e7a9976685052d6fc06c2" FOREIGN KEY ("deposito_id") REFERENCES "depositos"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "compras" ADD CONSTRAINT "FK_b1e865355eb311a4d7667faf65a" FOREIGN KEY ("registrado_por_id") REFERENCES "usuarios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "fardos" ADD CONSTRAINT "FK_4fd703eb88c0e3e4ea15738db0b" FOREIGN KEY ("categoria_id") REFERENCES "categorias"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "fardos" ADD CONSTRAINT "FK_7a30bea03568e88ba919c37b737" FOREIGN KEY ("deposito_id") REFERENCES "depositos"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "fardos" ADD CONSTRAINT "FK_599b3efc7e4bd71d8f3af98e8cb" FOREIGN KEY ("compra_id") REFERENCES "compras"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "fardos" ADD CONSTRAINT "FK_033f9aabaafd97a3ef07d9a888c" FOREIGN KEY ("vendido_por_id") REFERENCES "usuarios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "movimientos" ADD CONSTRAINT "FK_3140a7d5c41da0d008fb30a4756" FOREIGN KEY ("fardo_id") REFERENCES "fardos"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "movimientos" ADD CONSTRAINT "FK_4c2865c35bf8cd8a08aa438d58e" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "movimientos" ADD CONSTRAINT "FK_159f24df9c448380cac7ce737b0" FOREIGN KEY ("deposito_id") REFERENCES "depositos"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "accesos" ADD CONSTRAINT "FK_ccbc47e04aa446d86abc5f90d29" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "restablecimientos_contrasena" ADD CONSTRAINT "FK_867496e067353c4c2658148aaef" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "restablecimientos_contrasena" DROP CONSTRAINT "FK_867496e067353c4c2658148aaef"`);
        await queryRunner.query(`ALTER TABLE "accesos" DROP CONSTRAINT "FK_ccbc47e04aa446d86abc5f90d29"`);
        await queryRunner.query(`ALTER TABLE "movimientos" DROP CONSTRAINT "FK_159f24df9c448380cac7ce737b0"`);
        await queryRunner.query(`ALTER TABLE "movimientos" DROP CONSTRAINT "FK_4c2865c35bf8cd8a08aa438d58e"`);
        await queryRunner.query(`ALTER TABLE "movimientos" DROP CONSTRAINT "FK_3140a7d5c41da0d008fb30a4756"`);
        await queryRunner.query(`ALTER TABLE "fardos" DROP CONSTRAINT "FK_033f9aabaafd97a3ef07d9a888c"`);
        await queryRunner.query(`ALTER TABLE "fardos" DROP CONSTRAINT "FK_599b3efc7e4bd71d8f3af98e8cb"`);
        await queryRunner.query(`ALTER TABLE "fardos" DROP CONSTRAINT "FK_7a30bea03568e88ba919c37b737"`);
        await queryRunner.query(`ALTER TABLE "fardos" DROP CONSTRAINT "FK_4fd703eb88c0e3e4ea15738db0b"`);
        await queryRunner.query(`ALTER TABLE "compras" DROP CONSTRAINT "FK_b1e865355eb311a4d7667faf65a"`);
        await queryRunner.query(`ALTER TABLE "compras" DROP CONSTRAINT "FK_e46350e7a9976685052d6fc06c2"`);
        await queryRunner.query(`ALTER TABLE "compras" DROP CONSTRAINT "FK_ca9eaba8563202a8d8b9aba433d"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_4a5e6cfbdbc812a792643a9f44"`);
        await queryRunner.query(`DROP TABLE "restablecimientos_contrasena"`);
        await queryRunner.query(`DROP INDEX "public"."idx_accesos_usuario_fecha"`);
        await queryRunner.query(`DROP TABLE "accesos"`);
        await queryRunner.query(`DROP TYPE "public"."accesos_evento_enum"`);
        await queryRunner.query(`DROP INDEX "public"."idx_movimientos_fecha"`);
        await queryRunner.query(`DROP TABLE "movimientos"`);
        await queryRunner.query(`DROP TYPE "public"."movimientos_tipo_enum"`);
        await queryRunner.query(`DROP INDEX "public"."idx_fardos_activo_estado_deposito"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_4cabac373b298e5b48f52bd0e6"`);
        await queryRunner.query(`DROP TABLE "fardos"`);
        await queryRunner.query(`DROP TYPE "public"."fardos_estado_enum"`);
        await queryRunner.query(`DROP TABLE "compras"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_0c7287e2f695579246f9e4809d"`);
        await queryRunner.query(`DROP TABLE "depositos"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ccdf6cd1a34ea90a7233325063"`);
        await queryRunner.query(`DROP TABLE "categorias"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_63665765c1a778a770c9bd585d"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_0790a401b9d234fa921e9aa177"`);
        await queryRunner.query(`DROP TABLE "usuarios"`);
        await queryRunner.query(`DROP TYPE "public"."usuarios_rol_enum"`);
    }

}

