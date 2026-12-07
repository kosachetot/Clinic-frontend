// Colours the loading screen before the app starts. Kept in its own file (not inline in
// index.html) so the Content-Security-Policy can block all inline scripts.
const loaderColor = localStorage.getItem('loader-bg') || '#FFFFFF'
const primaryColor = localStorage.getItem('app-preset') || '#0D9394'

if (loaderColor)
  document.documentElement.style.setProperty('--loader-bg', loaderColor)

if (primaryColor)
  document.documentElement.style.setProperty('--loader-color', primaryColor)
