# DevVault

Biblioteca personal de conocimiento técnico: código, comandos, notas, configuraciones y enlaces, con búsqueda global y colecciones que se pueden compartir.

El diseño, las decisiones y la API están en [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md).

## Desarrollo

Necesitas Node 22.22 o posterior, pnpm y Docker.

```bash
pnpm install
cp .env.example .env
pnpm db:up
pnpm prisma generate
pnpm db:migrate
pnpm db:seed
pnpm dev
```

- App: http://localhost:5173
- Correos enviados (Mailpit): http://localhost:8025
- PostgreSQL: `localhost:5441`

`pnpm db:seed` crea la cuenta `demo@devvault.local`, con la contraseña indicada en `prisma/seed.ts`. Si la ejecutas otra vez, esa cuenta se borra y se crea de nuevo.

## Tests

Requieren `pnpm db:up`. Usan sus propias bases de datos, así que no tocan la de desarrollo.

```bash
pnpm typecheck
pnpm test
pnpm exec playwright install chromium
pnpm test:e2e
```

## Producción

La imagen sirve la API y el frontend, y aplica las migraciones al arrancar. Para probarla en local en http://localhost:3000:

```bash
docker compose --profile app up --build
```

Para desplegarla necesitas PostgreSQL 17, un servidor SMTP y un proxy con HTTPS. Las variables están en [.env.example](.env.example). Ten en cuenta:

- `APP_URL` debe ser la URL pública exacta, con `https`.
- `JWT_SECRET` debe ser nuevo: `openssl rand -base64 48`.
- `TRUST_PROXY` es el número de proxies delante de la app, normalmente `1`.
- Ejecuta una sola instancia: los límites de peticiones se guardan en memoria.
