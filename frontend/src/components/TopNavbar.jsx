import { useLocation } from 'react-router-dom'
import { Menu, RefreshCw, ScanSearch } from 'lucide-react'
import { NAVIGATION_ITEMS } from '../constants/navigation'
import Button from './Button'

/**
 * Clean light top navigation bar displaying active route context and live backend status.
 */
function TopNavbar({ onMenuOpen, healthState, onRefreshHealth }) {
  const { pathname } = useLocation()

  const activeItem =
    NAVIGATION_ITEMS.find((item) =>
      item.path === '/' ? pathname === '/' : pathname.startsWith(item.path)
    ) || NAVIGATION_ITEMS[0]

  const status = healthState?.status || 'offline'
  const statusConfig = {
    checking: {
      dotClass: 'bg-slate-400 animate-pulse',
      pillClass: 'bg-slate-50 border-slate-200/90 text-slate-600',
      label: 'Checking Backend...',
      title: 'Checking Flask API health (/api/health)',
    },
    connected: {
      dotClass: 'bg-road-green',
      pillClass: 'bg-emerald-50/80 border-emerald-200/80 text-road-green-ink',
      label: 'Backend Connected',
      title: `SQLite: ${healthState?.data?.database || 'connected'} • AI Model: ${
        healthState?.data?.ai_model_loaded ? 'Loaded' : 'Pending'
      }`,
    },
    offline: {
      dotClass: 'bg-amber-500',
      pillClass: 'bg-amber-50/80 border-amber-200/90 text-amber-800',
      label: 'Backend Offline',
      title: healthState?.error || 'Flask backend is not reachable',
    },
  }[status]

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/90 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onMenuOpen}
          aria-label="Open navigation menu"
          className="p-2 rounded-xl text-slate-600 hover:text-navy-950 hover:bg-slate-100 border border-slate-200 lg:hidden cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="hidden sm:inline font-medium">RoadGuard AI</span>
            <span className="hidden sm:inline text-slate-300">/</span>
            <span className="text-navy-950 font-semibold truncate">
              {activeItem.label}
            </span>
          </div>
          <p className="text-xs text-slate-500 truncate hidden md:block">
            {activeItem.description}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <div
          title={statusConfig.title}
          className={`hidden sm:inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${statusConfig.pillClass}`}
        >
          <span
            className={`h-2 w-2 rounded-full ${statusConfig.dotClass}`}
            aria-hidden="true"
          />
          <span>{statusConfig.label}</span>
          {onRefreshHealth ? (
            <button
              type="button"
              onClick={onRefreshHealth}
              disabled={status === 'checking'}
              aria-label="Refresh backend connection status"
              className="ml-0.5 p-0.5 rounded-full hover:bg-black/5 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw
                className={`w-3 h-3 ${status === 'checking' ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          ) : null}
        </div>

        <Button to="/detect" variant="primary" size="sm" icon={ScanSearch}>
          New Detection
        </Button>
      </div>
    </header>
  )
}

export default TopNavbar
