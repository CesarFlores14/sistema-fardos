# API del Sistema de Fardos

API NestJS + TypeORM + PostgreSQL/Neon. La sincronización automática del esquema está desactivada; se usan migraciones versionadas.

## Inicio local

1. Copia `.env.example` a `.env` y configura la URL pooled de Neon como `DATABASE_URL`, y la URL directa como `MIGRATION_DATABASE_URL`.
2. Ejecuta `npm ci`.
3. Ejecuta `npm run migration:run` para aplicar las migraciones en la rama de desarrollo.
4. Define `BOOTSTRAP_ADMIN_EMAIL` y `BOOTSTRAP_ADMIN_PASSWORD`; luego ejecuta `npm run seed:admin` una vez. La contraseña requiere 12 caracteres, mayúscula, minúscula, número y símbolo.
5. Ejecuta `npm run start:dev`.

Swagger: `/api/docs`. Estado: `/api/health`.

## Variables importantes

Las claves hCaptcha y de EmailJS solo van en variables privadas del backend. Para usar Gmail en Render, conecta Gmail en EmailJS, crea una plantilla con `to_email`, `to_name`, `reset_link` y `app_name`, y define los cuatro valores `EMAILJS_*` del archivo `.env.example`. SMTP queda como alternativa local; Render gratis bloquea sus puertos habituales. `FRONTEND_URL` debe contener el origen del frontend, sin `/api`; `PASSWORD_RESET_BASE_URL` debe apuntar al frontend y a `/restablecer-contrasena`. En Render configura `TRUST_PROXY_HOPS=1` para registrar la IP real detrás del proxy.

## Rutas principales

- `/api/auth`: login/logout, usuario actual, recuperación, restablecimiento y administración de usuarios.
- `/api/categorias`, `/api/depositos`: catálogos con eliminación lógica.
- `/api/fardos`, `/api/compras`, `/api/ventas`, `/api/movimientos`: inventario y operaciones.
- `/api/estadisticas`: resumen y series mensuales.
- `/api/accesos`: bitácora para administradores.

Revisa la especificación completa en Swagger. El comando de inicio de Render aplica las migraciones pendientes antes de arrancar la API mediante el `render.yaml` de la raíz del repositorio.

