import { useEffect, useState } from 'react'
import { Dialog, useToast } from '../components/ui.tsx'
import { api, ApiError } from '../lib/api.ts'
import { queryClient } from '../lib/queries.ts'

function CreateAccount({ className }: { className: string }) {
  const toast = useToast()
  async function leave() {
    try {
      await api.post('/auth/logout')
      // Recarga completa: descarta los datos de la demo que quedan en caché.
      location.assign('/register')
    } catch (error) {
      toast((error as Error).message)
    }
  }
  return (
    <button type="button" className={className} onClick={leave}>
      Crear cuenta
    </button>
  )
}

/** Aviso fijo de la demo y explicación cuando el servidor rechaza un cambio, venga de la pantalla que venga. */
export function Demo() {
  const [blocked, setBlocked] = useState(false)
  useEffect(
    () =>
      queryClient.getMutationCache().subscribe((event) => {
        if (event.type !== 'updated' || event.action.type !== 'error') return
        const { error } = event.action
        if (error instanceof ApiError && error.code === 'DEMO_READ_ONLY') setBlocked(true)
      }),
    [],
  )
  const close = () => setBlocked(false)
  return (
    <>
      <aside aria-label="Demo" className="bg-sunken px-4 py-2 text-center text-sm">
        Estás en la demo, de solo lectura. <CreateAccount className="link font-medium" />
      </aside>
      {blocked && (
        <Dialog title="La demo es de solo lectura" onClose={close}>
          <p className="text-muted">Puedes mirarlo todo, pero no cambiar nada. Crea tu cuenta para empezar tu propia biblioteca.</p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" className="btn btn-ghost" onClick={close}>
              Seguir mirando
            </button>
            <CreateAccount className="btn btn-primary" />
          </div>
        </Dialog>
      )}
    </>
  )
}
