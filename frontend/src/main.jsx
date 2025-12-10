import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { FastModeProvider } from './contexts/FastModeContext'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <FastModeProvider>
      <App />
    </FastModeProvider>
  </React.StrictMode>,
)
