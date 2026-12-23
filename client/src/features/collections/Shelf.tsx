import { Globe } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import type { CollectionSummary } from '../../../../shared/schemas/collection.ts'
import { RESOURCE_TYPES, type ResourceType } from '../../../../shared/schemas/resource.ts'
import { TYPES } from '../../components/types.tsx'

const MAX_SPINES = 24
// Alturas y grosores fijos por posición: una balda con libros distintos, estable entre visitas.
const HEIGHTS = ['h-[84%]', 'h-[70%]', 'h-[94%]', 'h-[78%]', 'h-[62%]', 'h-[88%]', 'h-[74%]']
const WIDTHS = ['w-6', 'w-4', 'w-7', 'w-5', 'w-3.5']

/** Dibuja cada elemento de la colección como un lomo con el color de su tipo. */
export function Spines({ types }: { types: ResourceType[] }) {
  return (
    <div aria-hidden className="border-ink flex h-32 items-end overflow-hidden border-b-[6px]">
      {types.slice(0, MAX_SPINES).map((type, i) => (
        <span
          key={i}
          style={{ transitionDelay: `${i * 20}ms` }}
          className={`shrink rounded-t-[2px] shadow-[inset_1px_0_rgb(0_0_0/0.3)] transition-[translate] duration-300 ease-(--ease) group-hover:-translate-y-2 ${TYPES[type].spine} ${HEIGHTS[i % 7]} ${WIDTHS[i % 5]}`}
        />
      ))}
      {types.length > MAX_SPINES && <span className="text-muted pb-1 pl-2 text-sm">+{types.length - MAX_SPINES}</span>}
    </div>
  )
}

const LETTER_HEIGHTS = ['82%', '94%', '74%', '88%', '68%', '100%']

/** Una palabra escrita en los lomos de una balda. Es decorativa: el texto real va aparte. */
export function Letters({ text, className }: { text: string; className: string }) {
  return (
    <div aria-hidden className={`letters ${className}`}>
      {[...text].map((letter, i) => (
        <span
          key={i}
          style={{ '--h': LETTER_HEIGHTS[i % 6], '--i': i } as CSSProperties}
          className={TYPES[RESOURCE_TYPES[i % RESOURCE_TYPES.length]!].spine}
        >
          {letter}
        </span>
      ))}
    </div>
  )
}

export const countLabel = (n: number) => (n === 1 ? '1 recurso' : `${n} recursos`)

export function Shelf({ collection: c }: { collection: CollectionSummary }) {
  return (
    <li className="group min-w-0">
      <Spines types={c.types} />
      <div className="pt-2.5">
        <Link to={`/collections/${c.id}`} className="font-stretch-condensed block truncate text-2xl leading-tight font-bold hover:underline">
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
