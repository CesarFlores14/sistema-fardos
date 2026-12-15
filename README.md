# Sistema de Fardos

Aplicación web React + NestJS para administrar el inventario de fardos de ropa: compras, ubicación, transferencias, ventas, usuarios, estadísticas y reportes.

## Arquitectura

- `frontend/`: React + Vite, interfaz adaptable a escritorio y móvil.
- `backend/`: API NestJS con autenticación JWT, validación, permisos, TypeORM y Swagger.
- Neon PostgreSQL: persistencia de usuarios, catálogos, inventario, operaciones y bitácora.

El navegador sirve React desde Vercel y llama a NestJS en Render; NestJS se conecta a Neon. El frontend no debe conectarse directamente a PostgreSQL.

## Desarrollo local

1. Configura `backend/.env` a partir de `backend/.env.example`; usa la rama Neon `dev-sistema-fardos`.
2. En `backend/`, ejecuta `npm ci`, luego `npm run migration:run` y `npm run start:dev`.
3. En `frontend/`, copia `.env.example` a `.env.local`, ejecuta `npm ci` y `npm run dev`.
4. Configura hCaptcha (clave pública en `frontend/.env.local`, clave secreta solo en `backend/.env`).
5. Crea el administrador con `BOOTSTRAP_ADMIN_EMAIL` y una contraseña fuerte en `backend/.env`, y ejecuta `npm run seed:admin` una sola vez.

Swagger: `http://localhost:3000/api/docs`. Estado de API y Neon: `http://localhost:3000/api/health`.

## Publicación

### Neon

Usa una rama separada para desarrollo y otra para producción. `DATABASE_URL` debe ser la URL pooled para la aplicación. `MIGRATION_DATABASE_URL` debe ser la URL directa. No subir `.env` ni compartir la cadena de conexión en GitHub.

### Render

`render.yaml` prepara el servicio NestJS desde `backend/`. En el asistente de Render, define las variables privadas que aparecen como `sync: false`; `FRONTEND_URL` debe ser el dominio final de Vercel. Configura `BOOTSTRAP_ADMIN_PASSWORD` con una contraseña fuerte para crear el administrador `cesarflorescorreo@gmail.com`. El comando de inicio aplica las migraciones pendientes y crea el administrador una sola vez antes de abrir la API (útil en el plan gratuito, donde el pre-deploy command no está disponible).

### Vercel

Importa el repositorio y elige `frontend` como directorio raíz. Comando de build: `npm run build`; salida: `dist`. Variables públicas requeridas: `VITE_API_URL=https://<servicio-render>/api` y `VITE_HCAPTCHA_SITE_KEY=<clave-pública>`. `frontend/vercel.json` activa el fallback de rutas de React.

### Correo de recuperación con Gmail

En EmailJS conecta Gmail en **Email Services**, crea una plantilla y usa estos campos: destinatario `{{to_email}}`, nombre `{{to_name}}`, enlace `{{reset_link}}` y nombre de aplicación `{{app_name}}`. En la configuración de la cuenta, permite acceso del servidor (Hybrid o Server-side). En Render define `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY` y `EMAILJS_PRIVATE_KEY`. La clave privada solo se guarda en Render y en `backend/.env`, nunca en Vercel ni GitHub. El plan gratuito de EmailJS es de 200 solicitudes mensuales; conectar una cuenta Gmail personal se recomienda para volúmenes bajos y pruebas.

## Funciones cubiertas

- Acceso con hCaptcha, contraseña con Argon2id, bloqueo por 3 intentos fallidos y permisos por rol.
- Solicitud y restablecimiento de contraseña por Gmail a través de EmailJS (HTTPS), con alternativas Resend o SMTP.
- CRUD con eliminación lógica para fardos, categorías, depósitos y usuarios.
- Compras que generan fardos y movimientos; ventas y transferencias transaccionales.
- Registro de accesos con IP, navegador, evento y hora.
- Gráficos de estadísticas; informes de ventas e inventario con vista previa e impresión/guardado en PDF.
- Documentación Swagger en `/api/docs`.

## Docker y Kubernetes

- Docker: `cd backend` y `docker compose up --build`; el archivo usa las variables de `backend/.env`.
- Kubernetes: manifiestos en `backend/k8s/`. Antes de aplicar, reemplaza la imagen y crea `sistema-fardos-secrets` con `database-url`, `migration-database-url`, `jwt-secret`, claves de hCaptcha y los datos EmailJS (o las claves de otro proveedor de correo). Ajusta el ConfigMap y `ingress.example.yaml` para dominio y enlace de recuperación; ejecuta `job-migrate.yaml` una vez antes de desplegar el API.

## Requisitos pendientes de cuentas externas

Para habilitar el inicio real hace falta crear un sitio hCaptcha y configurar su clave pública y secreta. Para correo en Render gratis, conecta Gmail en EmailJS y configura una plantilla y sus claves; Render bloquea SMTP saliente en puertos 25, 465 y 587. Para publicar se necesitan cuentas de GitHub, Render y Vercel y sus variables de entorno.
