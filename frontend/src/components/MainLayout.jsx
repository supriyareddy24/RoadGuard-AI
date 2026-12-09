import { useCallback, useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { checkApiHealth } from '../services/api'
import Sidebar from './Sidebar'
import TopNavbar from './TopNavbar'

/**
 * Primary application shell pairing white sidebar, top bar, and off-white canvas.
 */
function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [healthState, setHealthState] = useState({
    status: 'checking',
    data: null,
    error: null,
  })

  const refreshHealth = useCallback(async (signal) => {
    setHealthState((prev) => ({
      ...prev,
      status: 'checking',
      error: null,
    }))

    try {
      const result = await checkApiHealth({ signal })
      setHealthState({
        status: result.connected ? 'connected' : 'offline',
        data: result.data,
        error: result.error,
      })
    } catch (error) {
      if (error.name === 'AbortError') {
        return
      }
      setHealthState({
        status: 'offline',
        data: null,
        error: error.message || 'Backend service unavailable.',
      })
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    refreshHealth(controller.signal)
    return () => controller.abort()
  }, [refreshHealth])

  return (
    <div className="min-h-screen bg-canvas text-navy-950 flex">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        healthState={healthState}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopNavbar
          onMenuOpen={() => setSidebarOpen(true)}
          healthState={healthState}
          onRefreshHealth={() => refreshHealth()}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="max-w-7xl mx-auto">
            <Outlet context={{ healthState, refreshHealth }} />
          </div>
        </main>
      </div>
    </div>
  )
}

export default MainLayout
