import '@fontsource/barlow-condensed/800.css'
import '@fontsource/dm-sans/400.css'
import '@fontsource/dm-sans/500.css'
import '@fontsource/dm-sans/700.css'
import '@fontsource/dm-mono/500.css'
import './ui/styles.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { appliquerTheme, themeInitial } from './noyau/theme.js'

const theme = themeInitial()
appliquerTheme(theme)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('/sw.js')
}

createRoot(document.getElementById('racine')).render(
  <StrictMode>
    <App themeDepart={theme} />
  </StrictMode>,
)
