# Shellf

Biblioteca personal de conocimiento técnico: código, comandos, notas, configuraciones y enlaces, con búsqueda global y colecciones que se pueden compartir.

Para aprender a usarla, lee el [tutorial](docs/TUTORIAL.md).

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

`pnpm db:seed` crea la cuenta `demo@shellf.local`, con la contraseña indicada en `prisma/seed.ts`. Si la ejecutas otra vez, esa cuenta se borra y se crea de nuevo.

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

Para desplegarla necesitas PostgreSQL 17, un servicio de correo y un proxy con HTTPS. Las variables están en [.env.example](.env.example). Ten en cuenta:

- `APP_URL` debe ser la URL pública exacta, con `https`.
- `JWT_SECRET` debe ser nuevo: `openssl rand -base64 48`.
- Para el correo, define `RESEND_API_KEY` ([Resend](https://resend.com), por HTTPS) o `SMTP_URL`. Railway bloquea SMTP en los planes Free, Trial y Hobby: usa Resend. `MAIL_FROM` debe ser de un dominio verificado en el servicio.
- `TRUST_PROXY` es el número de proxies delante de la app, normalmente `1`. En Railway, usa en su lugar `CLIENT_IP_HEADER=x-real-ip`.
- Ejecuta una sola instancia: los límites de peticiones se guardan en memoria.

### shellf.pierooof.dev

La app corre en Railway (`shellf.up.railway.app`) y se publica en https://shellf.pierooof.dev con el Worker de Cloudflare de [cloudflare/](cloudflare/worker.js), que reenvía cada petición. Para actualizar el Worker:

```bash
npx wrangler deploy --config cloudflare/wrangler.jsonc
```
