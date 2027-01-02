import '@fontsource/barlow-condensed/800.css'
import '@fontsource/barlow/400.css'
import '@fontsource/barlow/500.css'
import '@fontsource/barlow/600.css'
import '@fontsource/barlow/700.css'
import './ui/styles.css'
import './ui/tournois.css'
import './ui/olympiades.css'
import './ui/palmares.css'
import './ui/pronos.css'
import './ui/badges.css'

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
