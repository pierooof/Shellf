<div align="center">

<img src="client/public/logo.svg" alt="" width="96">

# Shellf

**Tu biblioteca personal de código, comandos, notas, configuraciones y enlaces.**<br>
Guarda algo una vez y encuéntralo en segundos.

[Abrir la app](https://shellf.pierooof.dev) · [Tutorial](docs/TUTORIAL.md) · [Diseño técnico](docs/PROJECT_PLAN.md)

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![React 19](https://img.shields.io/badge/React_19-20232A?logo=react)
![Express 5](https://img.shields.io/badge/Express_5-000000?logo=express)
![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL_17-4169E1?logo=postgresql&logoColor=white)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/inicio-oscuro.png">
  <img src="docs/screenshots/inicio-claro.png" alt="Inicio de Shellf: cada recurso es un libro de color en una balda" width="900">
</picture>

</div>

## Contenido

- [Qué hace](#qué-hace)
- [Capturas](#capturas)
- [Cómo funciona](#cómo-funciona)
- [Tecnologías](#tecnologías)
- [Empezar en local](#empezar-en-local)
- [Tests](#tests)
- [Despliegue](#despliegue)
- [Seguridad](#seguridad)
- [Licencia](#licencia)

## Qué hace

- **Cinco tipos de recurso:** código, comandos, notas en Markdown, configuraciones y enlaces. Cada uno es un libro, y su color indica el tipo.
- **Búsqueda global** con <kbd>Ctrl</kbd>+<kbd>K</kbd> en títulos, descripciones, etiquetas, URL y dentro del código. Buscar `useEffect` encuentra `React.useEffect(`.
- **Organización** con etiquetas, categorías, favoritos y colecciones ordenables.
- **Colecciones compartidas** mediante un enlace, sin cuenta para quien lo recibe. Al hacerlas privadas, el enlace deja de funcionar.
- **Enlaces sin duplicados:** si ya guardaste una URL, te lleva a la que tienes.
- **Tema claro y oscuro**, uso completo con teclado y diseño adaptado al móvil.

## Capturas

| Un snippet, en tema oscuro | Búsqueda con filtros |
|---|---|
| ![Página de un snippet de TypeScript con el código resaltado](docs/screenshots/snippet.png) | ![Resultados de buscar «postgres»](docs/screenshots/busqueda.png) |

| Colección compartida, sin iniciar sesión | Móvil |
|---|---|
| ![Colección pública con dos fragmentos y botones para copiar](docs/screenshots/coleccion-publica.png) | <img src="docs/screenshots/movil.png" alt="Inicio en el móvil, con los libros apilados en horizontal" width="260"> |

## Cómo funciona

Shellf es un monolito modular. Un solo proceso de Express sirve la API en `/api` y el frontend compilado, así que comparten origen y no hace falta CORS.

```mermaid
flowchart LR
  B[Navegador<br/>React + TanStack Query] -->|HTTPS| W[Worker de Cloudflare]
  W --> M
  subgraph E[Contenedor en Railway]
    M[Middlewares<br/>helmet, límites, origen, sesión] --> R[Routes y controllers]
    R --> S[Services]
    S --> P[Repositories]
  end
  P -->|Prisma| D[(PostgreSQL)]
  S -->|HTTPS| X[Resend]
```

1. El navegador envía la sesión en una cookie `HttpOnly`. El servidor comprueba la firma del JWT y que la sesión siga en la base de datos, por eso cerrar sesión tiene efecto inmediato.
2. Los esquemas de Zod de `shared/` validan la entrada. El formulario y la API usan los mismos.
3. Los repositories incluyen el `userId` en cada consulta de datos privados. Un recurso ajeno responde 404, igual que uno inexistente.
4. La búsqueda se hace en PostgreSQL por subcadenas y ordena por relevancia: el título pesa más que la etiqueta, y esta más que el contenido.

```text
client/       frontend (React)
server/       API: middlewares y un módulo por área
shared/       esquemas y tipos comunes a cliente y servidor
prisma/       modelo de datos, migraciones y datos de ejemplo
tests/        unitarios, de integración y E2E
cloudflare/   Worker que publica la app en su dominio
docs/         tutorial, diseño técnico y capturas
```

El modelo de datos, la lista de endpoints y el porqué de cada decisión están en el [diseño técnico](docs/PROJECT_PLAN.md). La dirección visual, en [DESIGN.md](DESIGN.md).

## Tecnologías

| Área | Tecnologías |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS 4, TanStack Query, React Router, CodeMirror 6 |
| Backend | Node.js 22, Express 5, Zod, Prisma 7, jose, helmet |
| Datos | PostgreSQL 17 |
| Tests | Vitest, Supertest, Playwright, axe |
| Infraestructura | Docker, Railway, Cloudflare Workers, Resend |

Todo el código está en TypeScript, salvo el Worker y un script de tema en JavaScript.

## Empezar en local

Necesitas Node.js 22.22 o posterior, [pnpm](https://pnpm.io/installation) y Docker.

```bash
git clone https://github.com/pierooof/Shellf.git
cd Shellf
pnpm install
cp .env.example .env
pnpm db:up
pnpm prisma generate
pnpm db:migrate
pnpm db:seed
pnpm dev
```

| Servicio | Dirección |
|---|---|
| App | http://localhost:5173 |
| Correos enviados (Mailpit) | http://localhost:8025 |
| PostgreSQL | `localhost:5441` |

`pnpm db:seed` crea la cuenta `demo@shellf.local`, con la contraseña indicada en [prisma/seed.ts](prisma/seed.ts). Si lo ejecutas otra vez, esa cuenta se borra y se crea de nuevo.

## Tests

Requieren `pnpm db:up`. Usan sus propias bases de datos, así que no tocan la de desarrollo.

```bash
pnpm typecheck
pnpm test
pnpm exec playwright install chromium
pnpm test:e2e
```

## Despliegue

La imagen de Docker sirve la API y el frontend, y aplica las migraciones al arrancar. Para probarla en http://localhost:3000:

```bash
docker compose --profile app up --build
```

Para publicarla necesitas PostgreSQL 17, un servicio de correo y un proxy con HTTPS.

| Variable | Valor |
|---|---|
| `NODE_ENV` | `production`; la imagen ya lo define |
| `APP_URL` | URL pública exacta, con `https` |
| `DATABASE_URL` | Conexión a PostgreSQL |
| `JWT_SECRET` | Uno nuevo: `openssl rand -base64 48`. El de `.env.example` se rechaza fuera de `localhost` |
| `RESEND_API_KEY` o `SMTP_URL` | Servicio de correo. Railway bloquea SMTP en los planes Free, Trial y Hobby: usa Resend |
| `MAIL_FROM` | Remitente de un dominio verificado en ese servicio |
| `TRUST_PROXY` | Número de proxies delante de la app, normalmente `1` |
| `CLIENT_IP_HEADER` | En Railway, `x-real-ip` en lugar de `TRUST_PROXY` |
| `DEMO_ENABLED` | `true` muestra el botón «Ver demo»; apagado por defecto |

Ejecuta **una sola instancia**: los límites de peticiones se guardan en memoria.

La app pública corre en Railway, detrás del Worker de [cloudflare/worker.js](cloudflare/worker.js), que reenvía cada petición. Si usas tu propio dominio, cambia el host en ese archivo y la ruta en `cloudflare/wrangler.jsonc`, y despliégalo con:

```bash
npx wrangler deploy --config cloudflare/wrangler.jsonc
```

### Demo pública

La demo es una cuenta con datos inventados a la que se entra sin contraseña. El servidor rechaza cualquier cambio que intente hacer. Para activarla, crea los datos dentro del contenedor y después define `DEMO_ENABLED=true`:

```bash
node --import tsx prisma/demo.ts
```

El comando solo borra y vuelve a crear la cuenta de la demo, así que puedes repetirlo. Al hacerlo se cierran las visitas abiertas y cambia el enlace de su colección pública. En local usa `pnpm db:demo` y `DEMO_ENABLED=true` en `.env`.

## Seguridad

- Contraseñas con scrypt y sal aleatoria. Los enlaces de recuperación caducan a los 30 minutos y sirven una vez.
- Cookies `HttpOnly` y `SameSite=Lax`, comprobación de `Origin` en cada escritura y CSP sin scripts en línea.
- Límite de peticiones general y otro más estricto en la autenticación, por IP y por email.

**El contenido no se cifra en la aplicación.** No guardes contraseñas ni claves en Shellf.

## Licencia

[MIT](LICENSE) © 2026 Piero Funes
