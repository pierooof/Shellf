/** Clave para detectar enlaces repetidos. No sirve para navegar: la URL original se guarda aparte. */
export function normalizeUrl(input: string) {
  const url = new URL(input)
  for (const key of [...url.searchParams.keys()]) {
    if (key.toLowerCase().startsWith('utm_')) url.searchParams.delete(key)
  }
  url.searchParams.sort()
  const path = url.pathname.replace(/\/+$/, '')
  // #/ y #! identifican páginas en aplicaciones de una sola página.
  const hash = /^#[/!]/.test(url.hash) ? url.hash : ''
  const query = url.searchParams.size ? `?${url.searchParams}` : ''
  return url.host + path + query + hash
}
