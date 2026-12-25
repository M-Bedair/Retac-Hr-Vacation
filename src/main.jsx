import React from 'react'
import { MotionConfig } from 'motion/react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { AppProvider } from './state/AppContext.jsx'
import { I18nProvider } from './i18n/I18nContext.jsx'
import { ThemeProvider } from './state/ThemeContext.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider>
      <BrowserRouter>
        <I18nProvider>
          <AppProvider>
            <MotionConfig reducedMotion="user"><App /></MotionConfig>
          </AppProvider>
        </I18nProvider>
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>,
)
