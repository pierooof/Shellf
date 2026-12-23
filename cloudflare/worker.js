// Publica Shellf en shellf.pierooof.dev reenviando cada petición a Railway.
export default {
  fetch(request) {
    const url = new URL(request.url)
    url.hostname = 'shellf.up.railway.app'
    return fetch(new Request(url, request), { redirect: 'manual' })
  },
}
