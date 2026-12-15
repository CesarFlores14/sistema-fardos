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
5. Define `BOOTSTRAP_ADMIN_EMAIL` y una contraseña fuerte en `backend/.env`, y ejecuta `npm run seed:local` una sola vez. Crea el administrador y el empleado local de prueba `empleado` (`empleado@example.com`) con esa misma contraseña.

Swagger: `http://localhost:3000/api/docs`. Estado de API y Neon: `http://localhost:3000/api/health`.

## Publicación

### Neon

Usa una rama separada para desarrollo y otra para producción. `DATABASE_URL` debe ser la URL pooled para la aplicación. `MIGRATION_DATABASE_URL` debe ser la URL directa. No subir `.env` ni compartir la cadena de conexión en GitHub.

### Render

`render.yaml` define el servicio NestJS desde `backend/`. En Render, crea un Blueprint desde este repositorio y define las variables que aparecen como `sync: false`. `FRONTEND_URL` debe ser el dominio final de Vercel y `DATABASE_URL`/`MIGRATION_DATABASE_URL` deben apuntar a la base de producción de Neon. Usa una contraseña de administrador fuerte. El servicio aplica las migraciones y crea el administrador al iniciar.

### Vercel

En Vercel importa `CesarFlores14/sistema-fardos` y selecciona `frontend` como directorio raíz. Comando de build: `npm run build`; salida: `dist`. Variables públicas: `VITE_API_URL=https://<servicio-render>/api` y `VITE_HCAPTCHA_SITE_KEY=<clave-pública>`. `frontend/vercel.json` activa el fallback de rutas de React. El repositorio `sistema-fardos-web` creado por Vercel solo contiene un commit inicial; no es el repositorio fuente del proyecto.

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

Docker empaqueta la API NestJS en `backend/Dockerfile`. Desde `backend/`, ejecuta `docker compose up --build`; configura `backend/.env` previamente y comprueba `http://localhost:3000/api/health`. El proceso de base de datos usa Neon, no una base local dentro del contenedor.

El workflow `.github/workflows/publish-api-image.yml` construye la imagen del backend y la publica en GitHub Container Registry al actualizar `main`. En el primer uso, cambia la visibilidad del paquete `sistema-fardos-api` a público en GitHub → Packages para permitir descargas sin credenciales.

Los manifiestos de ejemplo están en `backend/k8s/`. Con un clúster Kubernetes y `kubectl` configurados, crea un Secret con las mismas claves del archivo `backend/.env.example` que usa la API (sin `NODE_ENV`, `PORT` ni variables de administrador), ajusta el ConfigMap y dominio en `backend/k8s/`, ejecuta el Job de migración y luego aplica Deployment y Service. El clúster necesita salida HTTPS hacia Neon, hCaptcha y EmailJS.

## Publicación actual

- Repositorio de código: <https://github.com/CesarFlores14/sistema-fardos>.
- Frontend Vercel: <https://sistema-fardos-web.vercel.app/>.
- API: al crear el servicio Render desde el Blueprint, su URL será la variable `VITE_API_URL` de Vercel más `/api`.
# Sistema de Fardos

## Ejecutar localmente desde VS Code

1. Abre esta carpeta en VS Code y confirma que las dependencias estén instaladas en `backend` y `frontend` (`npm ci` en cada carpeta, una sola vez).
2. Para que hCaptcha funcione en desarrollo, agrega `127.0.0.1 fardos.test` al archivo de hosts de Windows (`C:\Windows\System32\drivers\etc\hosts`, editándolo como administrador) y agrega `fardos.test` a los dominios permitidos de la sitekey en el panel de hCaptcha.
3. En **Terminal → Run Task...**, ejecuta `Fardos: backend (3000)` y `Fardos: frontend (5173)`. VS Code mantiene cada proceso en una terminal separada.
4. Abre <http://fardos.test:5173/>. El backend debe responder en <http://fardos.test:3000/api/health>.
5. Para detenerlos, usa `Ctrl+C` en cada terminal. No inicies una segunda copia mientras la primera siga ejecutándose: solo puede existir un servidor por puerto.

Si aparece `EADDRINUSE`, revisa y detén la terminal anterior que ocupa ese puerto, luego vuelve a ejecutar la tarea correspondiente. La tarea del frontend usa `--strictPort` para que Vite no cambie silenciosamente a otro puerto.

Las cuentas locales de prueba se pueden restablecer desde `backend` con `npm run seed:local`, después de configurar `backend/.env`. Este comando está restringido a desarrollo; restablece la contraseña configurada allí y limpia los bloqueos temporales de las cuentas `admin` y `empleado`.
