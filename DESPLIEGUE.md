# Guía de despliegue

El sistema es **un solo servicio**: la API (.NET) también sirve la aplicación web (React). Solo necesita ese servicio y una base de datos PostgreSQL.

## Qué está probado y qué no

| | Estado |
|---|---|
| Migraciones de PostgreSQL 17 y arranque de la versión publicada | Probado |
| 22 pruebas del backend contra SQLite **y** PostgreSQL | Probado |
| 42 pruebas de navegador (celular y computadora) sobre la versión publicada con PostgreSQL | Probado |
| Conexión por URL `postgresql://…` (formato de Render), reinicio sin perder datos, negarse a arrancar sin clave segura | Probado |
| `Dockerfile`, `docker-compose.yml`, `render.yaml` | **Sin probar**: en el equipo de desarrollo no hay Docker ni cuenta de Render. Revisa el primer arranque. |
| Respaldos (`pg_dump`) y restauración | **Sin probar**: el PostgreSQL de pruebas no traía `pg_dump`. Haz una restauración de práctica antes de confiar en ellos. |

## Opción A: servidor del colegio o un VPS (Docker)

Necesitas Docker con el plugin Compose.

```bash
cp .env.ejemplo .env
# Edita .env: JWT_KEY (openssl rand -base64 48), POSTGRES_PASSWORD y ADMIN_PASSWORD
docker compose up -d --build
docker compose logs -f app        # espera "Application started"
```

Abre `http://IP-DEL-SERVIDOR:8080` y entra con `admin` y la clave que pusiste en `.env`.

- **HTTPS:** el contenedor sirve HTTP. Con un dominio, pon delante Caddy o Nginx (Caddy obtiene el certificado solo) y define `ForwardedHeaders__Habilitado=true` en el servicio `app`. En una red local cerrada del colegio, HTTP funciona, pero las contraseñas viajan sin cifrar dentro de esa red.
- **Respaldos:** el servicio `respaldos` guarda una copia diaria en `./respaldos` y conserva 14 días. Copia esa carpeta a otro equipo o a un disco externo: un respaldo en la misma máquina no sirve si falla el disco.
- **Actualizar:** `git pull && docker compose up -d --build`. Las migraciones se aplican solas al arrancar.

## Opción B: Render

1. Sube el repositorio a GitHub.
2. En Render: **New → Blueprint** y elige el repositorio (usa `render.yaml`).
3. Cuando lo pida, escribe `Admin__Password`. `Jwt__Key` se genera sola.
4. Espera el primer despliegue y abre la URL `https://…onrender.com`.

Cuidado con los planes: el servicio gratuito se duerme tras 15 minutos sin uso (la primera visita tarda) y la base de datos gratuita **se borra a los 30 días**. Para un colegio usa planes de pago. Render hace copias automáticas de la base en planes de pago; revisa en su panel cuánto tiempo las conserva.

## Después del primer arranque

1. **Entra como administrador y cambia la contraseña** (`POST /api/auth/cambiar-password`, o crea otro administrador y desactiva el inicial).
2. **Crea las cuentas de los docentes** (Panel → Usuarios, con rol Docente) y luego los estudiantes.
3. **No ejecutes `scripts/sembrar_demo.py` en producción**: crea usuarios con claves conocidas. Es solo para pruebas.
4. Carga las palabras de los juegos (Panel → Palabras de juegos) y el contenido.
5. Define la contraseña del administrador solo con variables de entorno; no la dejes escrita en archivos del repositorio.

## Variables de entorno

| Variable | Obligatoria | Para qué |
|---|---|---|
| `Jwt__Key` | Sí | Firma de sesiones, mínimo 32 caracteres. Sin ella el servicio no arranca. |
| `Database__Provider` | Sí | `Postgres` (la imagen Docker ya lo define). |
| `ConnectionStrings__Default` | Sí | Formato `Host=…;Database=…;Username=…;Password=…` o URL `postgresql://…`. |
| `Admin__Usuario`, `Admin__Password` | Primer arranque | Crea el administrador inicial si no existe. |
| `ForwardedHeaders__Habilitado` | Detrás de un proxy | `true` en Render o con Caddy/Nginx: da la IP real y el HTTPS al servicio. Actívalo solo si el servicio **no** es accesible directamente desde internet. |
| `RateLimit__AuthPorMinuto` | No | Intentos de login por minuto y por IP (120). |
| `Auth__RegistroPublicoEstudiantes` | No | `false` por defecto: los docentes crean a los estudiantes (son menores). |
| `Swagger__Habilitado` | No | `true` publica la documentación de la API. Déjalo apagado en producción. |
| `Database__AplicarMigraciones` | No | `false` si prefieres aplicarlas a mano con `dotnet ef database update`. |

## Respaldos y restauración

```bash
# Respaldo manual (requiere pg_dump)
DATABASE_URL="postgresql://usuario:clave@host:5432/lectoescritura" scripts/respaldo.sh

# Restaurar en una base VACÍA (requiere psql)
DATABASE_URL="postgresql://…/lectoescritura_nueva" scripts/restaurar.sh respaldos/lectoescritura-AAAAMMDD-HHMM.sql.gz
```

Haz una restauración de práctica en una base temporal antes de necesitarla de verdad.

## Datos de menores

El sistema guarda nombre, grado, lecturas y puntajes de niños. Antes de usarlo con estudiantes: acuerda con la dirección quién puede ver los reportes, quién administra las cuentas y cuánto tiempo se conservan los datos; y confirma que la plataforma donde se aloja es aceptable para datos de estudiantes. Eso lo decide el centro educativo; el sistema solo da las herramientas (roles, desactivar cuentas, respaldos).

## Cambios en la base de datos

Si modificas las entidades:

```bash
cd src/Lectoescritura.Api
dotnet ef migrations add NombreDelCambio -o Data/Migraciones
```

La migración se genera para PostgreSQL y se aplica sola en el siguiente arranque.
