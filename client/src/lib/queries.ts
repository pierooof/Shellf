import { keepPreviousData, MutationCache, QueryCache, QueryClient, queryOptions, useQuery } from '@tanstack/react-query'
import type { User } from '../../../shared/schemas/auth.ts'
import type { Collection, CollectionSummary, PublicCollection } from '../../../shared/schemas/collection.ts'
import type { Category, Resource, ResourcePage, TagCount } from '../../../shared/schemas/resource.ts'
import { api, ApiError } from './api.ts'

const onError = (error: Error) => {
  // La sesión ha caducado o se ha cerrado en otro sitio: volver a la pantalla de acceso.
  if (error instanceof ApiError && error.status === 401 && queryClient.getQueryData(meQuery.queryKey)) {
    queryClient.setQueryData(meQuery.queryKey, null)
  }
}

export const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({ onError }),
  mutationCache: new MutationCache({
    onError,
    // Un cambio en un recurso afecta a listas, etiquetas y colecciones: se refresca lo visible.
    onSuccess: () => void queryClient.invalidateQueries(),
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
})

export const meQuery = queryOptions({
  queryKey: ['me'],
  queryFn: () =>
    api.get<User>('/me').catch((error) => {
      if (error instanceof ApiError && error.status === 401) return null
      throw error
    }),
  staleTime: Infinity,
})

/** Primero la sesión, que saca de las vistas privadas; después, los datos que dejaron en caché. */
export function forgetSession() {
  queryClient.setQueryData(meQuery.queryKey, null)
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'me' })
}

export const useDemoStatus = () =>
  useQuery({ queryKey: ['demo'], queryFn: () => api.get<{ enabled: boolean }>('/auth/demo') })

export const useMe = () => useQuery(meQuery)
export const useResources = (params: Record<string, string>) => {
  const query = new URLSearchParams(params).toString()
  return useQuery({
    queryKey: ['resources', query],
    queryFn: () => api.get<ResourcePage>(`/resources?${query}`),
    placeholderData: keepPreviousData,
  })
}
export const resourceQuery = (id: string) =>
  queryOptions({ queryKey: ['resource', id], queryFn: () => api.get<Resource>(`/resources/${id}`) })
export const useResource = (id: string) => useQuery(resourceQuery(id))
export const useTags = () => useQuery({ queryKey: ['tags'], queryFn: () => api.get<TagCount[]>('/tags') })
export const useCategories = () =>
  useQuery({ queryKey: ['categories'], queryFn: () => api.get<Category[]>('/categories') })
export const useCollections = () =>
  useQuery({ queryKey: ['collections'], queryFn: () => api.get<CollectionSummary[]>('/collections') })
export const useCollection = (id: string) =>
  useQuery({ queryKey: ['collection', id], queryFn: () => api.get<Collection>(`/collections/${id}`) })
export const usePublicCollection = (shareId: string) =>
  useQuery({
    queryKey: ['public', shareId],
    queryFn: () => api.get<PublicCollection>(`/public/collections/${encodeURIComponent(shareId)}`),
  })
