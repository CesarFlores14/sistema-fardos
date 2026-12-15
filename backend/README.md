# API del Sistema de Fardos

API NestJS + TypeORM + PostgreSQL/Neon. La sincronización automática del esquema está desactivada; se usan migraciones versionadas.

## Inicio local

1. Copia `.env.example` a `.env` y configura la URL pooled de Neon como `DATABASE_URL`, y la URL directa como `MIGRATION_DATABASE_URL`.
2. Ejecuta `npm ci`.
3. Ejecuta `npm run migration:run` para aplicar las migraciones en la rama de desarrollo.
4. Define `BOOTSTRAP_ADMIN_EMAIL` y una contraseña fuerte en `BOOTSTRAP_ADMIN_PASSWORD`; ejecuta `npm run seed:local` para crear el administrador y un empleado de prueba, ambos con esa contraseña. Solo funciona con `NODE_ENV=development`. El usuario de prueba es `empleado` / `empleado@example.com`.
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

## Docker Compose

Requiere Docker Desktop abierto. En `backend/.env`, usa la rama Neon `dev-sistema-fardos` y completa `DATABASE_URL`, `MIGRATION_DATABASE_URL`, `JWT_SECRET`, `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD` y las claves de hCaptcha/EmailJS. No uses la base de producción para esta demostración.

Desde la carpeta `backend`, ejecuta `docker compose up --build`. Compose compila la imagen y ejecuta, en orden, las migraciones, la creación idempotente del administrador inicial y la API. Comprueba `http://localhost:3000/api/health` y Swagger en `http://localhost:3000/api/docs`. Detén los contenedores con `Ctrl+C`; ejecuta `docker compose down` para quitarlos.

## Kubernetes local

Requiere Docker Desktop con Kubernetes habilitado y `kubectl` apuntando al clúster local. La imagen se publica en GHCR con cada cambio de `backend/`; espera a que la acción **Publicar imagen de la API** termine correctamente. En el primer uso, configura el paquete `sistema-fardos-api` como público en GitHub → Packages para que el clúster pueda descargarla.

Desde `backend`, selecciona el contexto local de Kubernetes y crea el Secret usando el `.env` local (que nunca se sube):

```powershell
kubectl config current-context
kubectl create secret generic sistema-fardos-secrets --from-env-file=.env --dry-run=client -o yaml | kubectl apply -f -
kubectl apply -f k8s/configmap.example.yaml
kubectl delete job sistema-fardos-migrate sistema-fardos-seed-admin --ignore-not-found
kubectl apply -f k8s/job-migrate.yaml
kubectl wait --for=condition=complete job/sistema-fardos-migrate --timeout=180s
kubectl apply -f k8s/job-seed-admin.yaml
kubectl wait --for=condition=complete job/sistema-fardos-seed-admin --timeout=180s
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
kubectl rollout status deployment/sistema-fardos-api
kubectl port-forward service/sistema-fardos-api 3000:80
```

El `.env` debe apuntar a la rama Neon de desarrollo. En otra terminal, comprueba `http://localhost:3000/api/health` y `http://localhost:3000/api/docs`. `Ctrl+C` detiene el reenvío del puerto; `kubectl delete -f k8s/deployment.yaml -f k8s/service.yaml` elimina Deployment y Service. Para volver a ejecutar los Jobs, elimina los Jobs anteriores y aplícalos de nuevo.
