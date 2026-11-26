# Lectoescritura: backend

API en ASP.NET Core (.NET 10) para el sistema de lectoescritura infantil del Complejo Educativo Cantón El Sunza.

## Ejecutar en desarrollo

    cd src/Lectoescritura.Api
    dotnet run

Abre `http://localhost:5223/swagger`. En desarrollo se crea la base SQLite `lectoescritura.db`,
el usuario `admin` (clave en `appsettings.Development.json`) y unas palabras de ejemplo.
Cambia esa clave: es solo para desarrollo.

## Pruebas

    dotnet test

## Producción

| Variable | Qué es |
|---|---|
| `Jwt__Key` | Clave de firma, mínimo 32 caracteres. Obligatoria: sin ella el servidor no arranca. |
| `Database__Provider` | `Postgres` (por defecto `Sqlite`). |
| `ConnectionStrings__Default` | Cadena de conexión de PostgreSQL. |
| `Admin__Usuario`, `Admin__Password` | Administrador inicial (se crea una sola vez). |
| `Cors__Origenes__0` | URL del frontend. |
| `RateLimit__AuthPorMinuto` | Intentos de login por minuto y por IP (120 por defecto; un colegio comparte una sola IP). |
| `Auth__RegistroPublicoEstudiantes` | `false` por defecto: los estudiantes los crea el docente. |

En desarrollo (SQLite) el esquema se crea solo. En producción (PostgreSQL) se aplican las migraciones al arrancar. Guía completa: [DESPLIEGUE.md](DESPLIEGUE.md).

## Flujo de revisión

Todo cuento, poema o refrán nace en **Borrador** y pasa por **EnRevision** y **Aprobado**.
Quien lo creó no puede aprobarlo (solo el administrador). Editar un contenido aprobado lo regresa a Borrador.
Los estudiantes solo ven contenido aprobado.

## Endpoints

| Ruta | Quién |
|---|---|
| `POST /api/auth/login`, `GET /api/auth/yo`, `POST /api/auth/cambiar-password` | todos |
| `/api/usuarios` | administrador; el docente solo estudiantes |
| `/api/cuentos`, `/api/poemas`, `/api/refranes` (lista con filtros `ciclo`, `tema`, `valor`, `q`, `estado`) | leer: todos; escribir: personal |
| `PUT .../{id}/estado` | personal |
| `/api/preguntas` y `POST /api/preguntas/{id}/responder` | clave de respuestas solo para personal |
| `/api/progreso/lecturas`, `/puntajes`, `/mio` | estudiante |
| `/api/progreso/reporte`, `/estudiantes/{id}` | personal |
| `/api/palabras` | leer: todos; escribir: personal |
| `/api/carga-masiva/{cuentos,poemas,refranes}` | personal; importa como Borrador |
| `/api/bitacora-ia` | personal |

## Frontend (carpeta `web/`)

React + TypeScript + Vite. Necesita Node.js 20 o más nuevo.

    # terminal 1: backend
    cd src/Lectoescritura.Api && dotnet run
    # terminal 2: frontend (reenvía /api al backend)
    cd web && npm install && npm run dev       # http://localhost:5173
    # opcional: datos de demostración (solo desarrollo)
    python3 scripts/sembrar_demo.py

Usuarios de demostración (clave `Demo-12345`): estudiantes `ana`, `luis`; docentes `docente1`, `docente2`. Administrador: `admin`.

    cd web && npm test         # lógica de los juegos
    cd web && npm run build    # genera web/dist para publicar

En producción sirve `web/dist` con cualquier hosting estático y publica la API bajo la misma dirección en `/api`
(o define `Cors__Origenes__0` en el backend si van en dominios distintos y ajusta las rutas de `src/api.ts`).

Estudiante: cuentos con visor (letra ajustable, modo lectura, voz alta, preguntas), poemas, refranes, 5 juegos y progreso.
Docente: revisión y publicación, formularios, preguntas con clave, carga masiva, palabras, usuarios, reporte y bitácora de IA.

## Pruebas en navegador (Playwright)

Prueban el sistema como lo usaría una persona (clics reales) en celular y en computadora, incluyendo
accesibilidad (contraste, etiquetas y roles, en modo claro, oscuro y de lectura).

    # una sola vez
    cd web && npx playwright install chromium
    # con backend y frontend en marcha y datos de demostración sembrados:
    npm run e2e

Las pruebas crean usuarios y contenido con nombres únicos, así que se pueden repetir sin limpiar la base.
# lectoescritura
