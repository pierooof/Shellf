import { useState } from 'react'
import { Link } from 'react-router'
import { Empty, useTitle } from '../../components/ui.tsx'
import { CategoriesDialog } from './CategoriesDialog.tsx'
import { ResourceBrowser } from './ResourceBrowser.tsx'

export function Snippets() {
  useTitle('Snippets')
  return (
    <>
      <h1 className="mb-5">Snippets</h1>
      <ResourceBrowser
        scope="snippets"
        empty={
          <Empty title="Guarda tu primer snippet">
            <p>Código, comandos, notas o configuraciones que quieras volver a encontrar.</p>
            <Link to="/new" className="btn btn-primary mt-4">
              Crear snippet
            </Link>
          </Empty>
        }
      />
    </>
  )
}

export function Bookmarks() {
  useTitle('Bookmarks')
  const [managing, setManaging] = useState(false)
  return (
    <>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h1>Bookmarks</h1>
        <button type="button" className="btn btn-secondary" onClick={() => setManaging(true)}>
          Categorías
        </button>
      </div>
      {managing && <CategoriesDialog onClose={() => setManaging(false)} />}
      <ResourceBrowser
        scope="bookmarks"
        empty={
          <Empty title="Guarda tu primer enlace">
            <p>Documentación, artículos y herramientas a los que vuelves a menudo.</p>
            <Link to="/new?type=BOOKMARK" className="btn btn-primary mt-4">
              Guardar enlace
            </Link>
          </Empty>
        }
      />
    </>
  )
}

export function Favorites() {
  useTitle('Favoritos')
  return (
    <>
      <h1 className="mb-5">Favoritos</h1>
      <ResourceBrowser
        scope="favorites"
        empty={<Empty title="Aún no hay favoritos">Marca la estrella de un recurso para tenerlo a mano aquí.</Empty>}
      />
    </>
  )
}

export function Search() {
  useTitle('Búsqueda')
  return (
    <>
      <h1 className="mb-5">Búsqueda</h1>
      <ResourceBrowser
        scope="search"
        empty={<Empty title="Tu biblioteca está vacía">Crea un recurso y aparecerá aquí.</Empty>}
      />
    </>
  )
}
