import { NavLink } from 'react-router-dom'
import { Menu } from 'lucide-react'
import { useState, useRef, useEffect } from 'react'
import t from '../translations/en'

const Navbar = ({ toggleSidebar }) => {
  // User menu removed (minimal navbar)

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-gray-200 shadow-sm">
      <div className="flex items-center justify-between h-16 px-4 lg:px-6">
        {/* Left side - Mobile menu button */}
        <div className="flex items-center gap-4">
          <button
            onClick={toggleSidebar}
            className="lg:hidden p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Toggle menu"
          >
            <Menu className="w-6 h-6" />
          </button>
          
          {/* Breadcrumb or page title could go here */}
          <div className="hidden md:block">
            <h1 className="text-lg font-semibold text-gray-900">
              {/* Dynamic page title can be added here */}
            </h1>
          </div>
        </div>

        {/* user removed from navbar per request */}
        <div />
      </div>
    </header>
  )
}

export default Navbar
