import { expect, test } from 'vitest'
import { createResourceSchema, listResourcesSchema } from '../../shared/schemas/resource.ts'

const link = (url: string) => createResourceSchema.safeParse({ type: 'BOOKMARK', title: 'x', url })

test.each(['javascript:alert(1)', 'data:text/html,<script>', 'file:///etc/passwd', '//sin-esquema', 'texto'])(
  'rechaza la URL %s',
  (url) => expect(link(url).success).toBe(false),
)

test('acepta http y https', () => {
  expect(link('http://example.com').success).toBe(true)
  expect(link('https://example.com/a?b=c').success).toBe(true)
})

test('normaliza y deduplica etiquetas', () => {
  const result = createResourceSchema.parse({
    type: 'NOTE',
    title: 'x',
    content: 'y',
    tags: [' React ', 'react', 'Node JS', 'c++'],
  })
  expect(result.tags).toEqual(['react', 'node-js', 'c++'])
})

test('comandos y notas tienen lenguaje por defecto', () => {
  const base = { title: 'x', content: 'y' }
  expect(createResourceSchema.parse({ type: 'COMMAND', ...base })).toMatchObject({ language: 'shell' })
  expect(createResourceSchema.parse({ type: 'NOTE', ...base })).toMatchObject({ language: 'markdown' })
  expect(createResourceSchema.parse({ type: 'CODE', ...base })).toMatchObject({ language: 'text' })
})

test('los filtros separan valores por comas y descartan tipos inventados', () => {
  expect(listResourcesSchema.parse({ type: 'CODE,NOTE', tag: 'a,b' })).toMatchObject({
    type: ['CODE', 'NOTE'],
    tag: ['a', 'b'],
  })
  expect(listResourcesSchema.safeParse({ type: 'OTRO' }).success).toBe(false)
  expect(listResourcesSchema.safeParse({ limit: '5000' }).success).toBe(false)
})
