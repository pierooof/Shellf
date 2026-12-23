import { config } from '../server/config.ts'
import { prisma } from '../server/database/client.ts'
import { register } from '../server/modules/auth/auth.service.ts'
import { addItem, createCollection } from '../server/modules/collections/collections.service.ts'
import { createCategory } from '../server/modules/categories/categories.service.ts'
import { createResource, updateResource } from '../server/modules/resources/resources.service.ts'
import { createResourceSchema, type CreateResourceInput } from '../shared/schemas/resource.ts'

const DEMO = { email: 'demo@devvault.local', name: 'Demo', password: 'devvault-demo' }

if (config.NODE_ENV === 'production') throw new Error('Los datos de ejemplo son solo para desarrollo.')

await prisma.user.deleteMany({ where: { email: DEMO.email } })
const { user } = await register(DEMO)
const docs = await createCategory(user.id, 'Documentación')
await createCategory(user.id, 'Herramientas')

const add = async (input: CreateResourceInput) => createResource(user.id, createResourceSchema.parse(input))

const debounce = await add({
  type: 'CODE',
  title: 'useDebounce en React',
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
await add({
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
await updateResource(user.id, debounce.id, { isFavorite: true })
await updateResource(user.id, prune.id, { isFavorite: true })

const start = await createCollection(user.id, { name: 'Arranque de proyecto', description: 'Lo que copio en cada repositorio nuevo.' })
for (const r of [prune, nginx, debounce, mdn]) await addItem(user.id, start.id, r.id)
const db = await createCollection(user.id, { name: 'Bases de datos', description: '' })
await addItem(user.id, db.id, note.id)

console.log(`Datos de ejemplo creados. Entra con ${DEMO.email} y la contraseña de prisma/seed.ts.`)
await prisma.$disconnect()
