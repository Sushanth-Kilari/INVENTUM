import './lib/motion' // keep first
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/bricolage-grotesque/wdth.css'
import '@fontsource-variable/instrument-sans/index.css'
import '@fontsource-variable/jetbrains-mono/index.css'
import './lib/theme'
import './styles/global.css'
import './styles/paper.css'
import './styles/fx.css'
import './styles/spidey.css'
import './styles/space.css'
import './styles/stage.css'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'

// last safety net: a crash anywhere shows a calm message with a way back, never a blank page
const lastResort = (
  <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center', background: '#0C1712', color: '#F6FDF8', fontFamily: 'system-ui, sans-serif' }}>
    <div>
      <h1 style={{ fontSize: '2rem', margin: '0 0 12px' }}>INVENTUM hit a snag.</h1>
      <p style={{ margin: '0 0 20px', color: '#E3F8EA' }}>Reload the page, or open the lighter version.</p>
      <a href="/?lite=1" style={{ color: '#0C1712', background: '#F6FDF8', padding: '12px 20px', borderRadius: 99, textDecoration: 'none', fontWeight: 600 }}>Open Lite mode</a>
    </div>
  </div>
)

createRoot(document.getElementById('root')).render(
  <ErrorBoundary fallback={lastResort}>
    <App />
  </ErrorBoundary>,
)
