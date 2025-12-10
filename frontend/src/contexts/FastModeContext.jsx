import React, { createContext, useContext, useEffect, useState } from 'react'

const FastModeContext = createContext()

export function FastModeProvider({ children }) {
  const [fastMode, setFastMode] = useState(() => {
    try {
      const stored = localStorage.getItem('fastMode')
      return stored === '1' || stored === 'true'
    } catch (e) {
      return false
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem('fastMode', fastMode ? '1' : '0')
    } catch (e) {
      // ignore
    }

    const html = document.documentElement
    if (fastMode) {
      html.classList.add('fast-mode')
    } else {
      html.classList.remove('fast-mode')
    }
  }, [fastMode])

  const toggle = () => setFastMode((v) => !v)

  return (
    <FastModeContext.Provider value={{ fastMode, setFastMode, toggle }}>
      {children}
    </FastModeContext.Provider>
  )
}

export function useFastMode() {
  const ctx = useContext(FastModeContext)
  if (!ctx) throw new Error('useFastMode must be used within FastModeProvider')
  return ctx
}

export default FastModeContext
