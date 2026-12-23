import { Globe } from 'lucide-react'
import { Link } from 'react-router'
import type { CollectionSummary } from '../../../../shared/schemas/collection.ts'
import type { ResourceType } from '../../../../shared/schemas/resource.ts'
import { TYPES } from '../../components/types.tsx'

const MAX_SPINES = 24
// Alturas y grosores fijos por posición: una balda con libros distintos, estable entre visitas.
const HEIGHTS = ['h-11', 'h-9', 'h-12', 'h-10', 'h-8', 'h-11', 'h-10']
const WIDTHS = ['w-2.5', 'w-2', 'w-3', 'w-2', 'w-2.5']

/** Dibuja cada elemento de la colección como un lomo con el color de su tipo. */
export function Spines({ types }: { types: ResourceType[] }) {
  return (
    <div aria-hidden className="border-control/70 flex h-14 items-end gap-0.5 overflow-hidden border-b-2 px-1">
      {types.slice(0, MAX_SPINES).map((type, i) => (
        <span key={i} className={`shrink-0 rounded-t-[2px] ${TYPES[type].spine} ${HEIGHTS[i % 7]} ${WIDTHS[i % 5]}`} />
      ))}
      {types.length > MAX_SPINES && <span className="text-muted pb-1 pl-1 text-xs">+{types.length - MAX_SPINES}</span>}
    </div>
  )
}

export const countLabel = (n: number) => (n === 1 ? '1 recurso' : `${n} recursos`)

export function Shelf({ collection: c }: { collection: CollectionSummary }) {
  return (
    <li className="min-w-0">
      <Spines types={c.types} />
      <div className="pt-2.5">
        <Link to={`/collections/${c.id}`} className="block truncate font-medium hover:underline">
          {c.name}
        </Link>
        <p className="text-muted flex items-center gap-3 text-sm">
          {countLabel(c.types.length)}
          {c.visibility === 'PUBLIC' && (
            <span className="inline-flex items-center gap-1">
              <Globe size={13} aria-hidden /> Pública
            </span>
          )}
        </p>
      </div>
    </li>
  )
}
