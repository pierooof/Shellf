import { createCategory } from '../server/modules/categories/categories.service.ts'
import { addItem, createCollection, updateCollection } from '../server/modules/collections/collections.service.ts'
import { createResource } from '../server/modules/resources/resources.service.ts'
import { createResourceSchema, type CreateResourceInput } from '../shared/schemas/resource.ts'

/** Biblioteca inventada para una cuenta vacía. La usan los datos de desarrollo y la demo pública. */
export async function fillLibrary(userId: string) {
  const docs = await createCategory(userId, 'Documentación')
  const tools = await createCategory(userId, 'Herramientas')

  const add = async (input: CreateResourceInput) => createResource(userId, createResourceSchema.parse(input))

  const debounce = await add({
    type: 'CODE',
    title: 'useDebounce en React',
    isFavorite: true,
    description: 'Retrasa un valor hasta que deja de cambiar.',
    language: 'typescript',
    tags: ['react', 'hooks'],
    content: `import { useEffect, useState } from 'react'

export function useDebounce<T>(value: T, delay = 250) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}
`,
  })
  const prune = await add({
    type: 'COMMAND',
    title: 'Borrar ramas ya fusionadas',
    isFavorite: true,
    description: 'Conserva main y la rama actual.',
    tags: ['git'],
    content: `git branch --merged main | grep -vE '^\\*|main' | xargs -r git branch -d`,
  })
  const nginx = await add({
    type: 'CONFIG',
    title: 'Proxy inverso con WebSocket',
    language: 'nginx',
    tags: ['nginx', 'deploy'],
    content: `location / {
  proxy_pass http://127.0.0.1:3000;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_set_header Host $host;
}
`,
  })
  const note = await add({
    type: 'NOTE',
    title: 'Cuándo crear un índice en PostgreSQL',
    tags: ['postgres'],
    content: `Un índice ayuda cuando la consulta devuelve **una parte pequeña** de la tabla.

- Mide antes con \`EXPLAIN (ANALYZE, BUFFERS)\`.
- En índices compuestos, primero las columnas con igualdad.
- Cada índice hace más lentas las escrituras.
`,
  })
  const mdn = await add({
    type: 'BOOKMARK',
    title: 'Guía de AbortController',
    description: 'Cancelar peticiones y listeners.',
    url: 'https://developer.mozilla.org/es/docs/Web/API/AbortController',
    categoryId: docs.id,
    tags: ['javascript', 'web'],
  })
  const pagination = await add({
    type: 'CODE',
    title: 'Paginación por cursor',
    language: 'sql',
    tags: ['postgres', 'sql'],
    content: `SELECT id, title, created_at
FROM posts
WHERE (created_at, id) < ($1, $2)
ORDER BY created_at DESC, id DESC
LIMIT 20;
`,
  })
  const retry = await add({
    type: 'CODE',
    title: 'Reintentar con espera creciente',
    description: 'Para llamadas de red que fallan de vez en cuando.',
    language: 'typescript',
    tags: ['javascript', 'web'],
    content: `export async function retry<T>(run: () => Promise<T>, attempts = 3): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await run()
    } catch (error) {
      if (i === attempts - 1) throw error
      await new Promise((resolve) => setTimeout(resolve, 2 ** i * 250))
    }
  }
}
`,
  })
  const port = await add({
    type: 'COMMAND',
    title: 'Ver qué proceso ocupa un puerto',
    tags: ['linux', 'red'],
    content: `ss -ltnp 'sport = :3000'`,
  })
  const compose = await add({
    type: 'CONFIG',
    title: 'PostgreSQL con Docker Compose',
    description: 'Solo para desarrollo: la contraseña es de ejemplo.',
    language: 'yaml',
    tags: ['docker', 'postgres'],
    content: `services:
  db:
    image: postgres:17-alpine
    environment:
      POSTGRES_PASSWORD: ejemplo
    ports: ["127.0.0.1:5432:5432"]
    volumes:
      - db-data:/var/lib/postgresql/data

volumes:
  db-data:
`,
  })
  await add({
    type: 'NOTE',
    title: 'Lista antes de publicar una versión',
    isFavorite: true,
    tags: ['deploy'],
    content: `## Antes

- [ ] Las migraciones funcionan con la versión anterior
- [ ] Los tests pasan en limpio
- [ ] Hay una copia de seguridad reciente

## Después

1. Comprobar \`/api/health\`.
2. Mirar los errores durante **15 minutos**.
`,
  })
  const explain = await add({
    type: 'BOOKMARK',
    title: 'Usar EXPLAIN en PostgreSQL',
    description: 'Cómo leer un plan de ejecución.',
    url: 'https://www.postgresql.org/docs/current/using-explain.html',
    categoryId: docs.id,
    tags: ['postgres', 'sql'],
  })
  await add({
    type: 'BOOKMARK',
    title: 'Regex101',
    description: 'Probar expresiones regulares y entender cada parte.',
    url: 'https://regex101.com/',
    categoryId: tools.id,
    isFavorite: true,
    tags: ['regex'],
  })

  const start = await createCollection(userId, { name: 'Arranque de proyecto', description: 'Lo que copio en cada repositorio nuevo.' })
  for (const r of [prune, nginx, debounce, retry, port, mdn]) await addItem(userId, start.id, r.id)
  await updateCollection(userId, start.id, { visibility: 'PUBLIC' })
  const db = await createCollection(userId, { name: 'Bases de datos', description: 'Consultas, índices y entorno local.' })
  for (const r of [note, pagination, explain, compose]) await addItem(userId, db.id, r.id)
}
