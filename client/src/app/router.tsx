import { createBrowserRouter, Navigate, Outlet, useLocation, useRouteError } from 'react-router'
import { ErrorState, Loading, useTitle } from '../components/ui.tsx'
import { ForgotPassword, Login, Register, ResetPassword } from '../features/auth/AuthPages.tsx'
import { CollectionPage } from '../features/collections/CollectionPage.tsx'
import { CollectionsPage } from '../features/collections/CollectionsPage.tsx'
import { PublicCollectionPage } from '../features/collections/PublicCollectionPage.tsx'
import { Letters } from '../features/collections/Shelf.tsx'
import { Dashboard } from '../features/dashboard/Dashboard.tsx'
import { ProfilePage } from '../features/profile/ProfilePage.tsx'
import { Bookmarks, Favorites, Search, Snippets } from '../features/resources/lists.tsx'
import { EditResource, NewResource } from '../features/resources/ResourceFormPage.tsx'
import { ResourcePage } from '../features/resources/ResourcePage.tsx'
import { useMe } from '../lib/queries.ts'
import { Layout } from './Layout.tsx'

function RequireSession() {
  const { data: user, error, isPending, refetch } = useMe()
  const { pathname, search } = useLocation()
  if (isPending) return <Loading />
  if (error) return <ErrorState error={error} retry={refetch} />
  if (!user) return <Navigate to="/login" replace state={{ from: pathname + search }} />
  return <Layout user={user} />
}

/** Con sesión, las pantallas de acceso llevan a donde se quería ir. */
function GuestOnly() {
  const { data: user, isPending } = useMe()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/'
  if (isPending) return <Loading />
  return user ? <Navigate to={from} replace /> : <Outlet />
}

function NotFound() {
  useTitle('Página no encontrada')
  return (
    <>
      <Letters text="404" className="h-72 max-w-md" />
      <h1 className="mt-6">Este hueco está vacío</h1>
      <p className="text-muted mt-3">La página no existe. Revisa la dirección o usa el buscador.</p>
    </>
  )
}

function CrashPage() {
  console.error(useRouteError())
  return (
    <main className="mx-auto max-w-lg px-4 py-20">
      <ErrorState error={new Error('Esta pantalla ha fallado.')} retry={() => location.reload()} />
    </main>
  )
}

export const router = createBrowserRouter([
  {
    errorElement: <CrashPage />,
    children: [
      {
        element: <GuestOnly />,
        children: [
          { path: '/login', element: <Login /> },
          { path: '/register', element: <Register /> },
          { path: '/forgot-password', element: <ForgotPassword /> },
        ],
      },
      { path: '/reset-password', element: <ResetPassword /> },
      { path: '/c/:shareId', element: <PublicCollectionPage /> },
      {
        element: <RequireSession />,
        children: [
          { path: '/', element: <Dashboard /> },
          { path: '/snippets', element: <Snippets /> },
          { path: '/bookmarks', element: <Bookmarks /> },
          { path: '/favorites', element: <Favorites /> },
          { path: '/search', element: <Search /> },
          { path: '/new', element: <NewResource /> },
          { path: '/r/:id', element: <ResourcePage /> },
          { path: '/r/:id/edit', element: <EditResource /> },
          { path: '/collections', element: <CollectionsPage /> },
          { path: '/collections/:id', element: <CollectionPage /> },
          { path: '/profile', element: <ProfilePage /> },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
])
