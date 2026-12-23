// Se carga antes de pintar para evitar un destello con el tema equivocado.
;(function () {
  var saved = null
  try {
    saved = localStorage.getItem('theme')
  } catch (e) {}
  var dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
})()
