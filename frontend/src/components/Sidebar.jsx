import { NavLink } from 'react-router-dom'
import { MapPin, ShieldCheck, X } from 'lucide-react'
import { NAVIGATION_ITEMS } from '../constants/navigation'

const NAV_SECTIONS = ['Workspace', 'System']

/**
 * Responsive white sidebar navigation supporting desktop rail and mobile drawer.
 */
function Sidebar({ isOpen, onClose, healthState }) {
  const status = healthState?.status || 'offline'
  const aiLoaded = Boolean(healthState?.data?.ai_model_loaded)

  let footerMessage =
    'Flask backend offline. Start backend/app.py to load SQLite data.'
  if (status === 'checking') {
    footerMessage = 'Checking Flask API and SQLite connectivity...'
  } else if (status === 'connected') {
    footerMessage = aiLoaded
      ? 'Flask API, SQLite, and YOLO model weights are active.'
      : 'Flask API & SQLite connected. YOLO model weights pending Stage 4.'
  }

  return (
    <>
      {isOpen ? (
        <div
          className="fixed inset-0 z-40 bg-navy-950/35 backdrop-blur-xs lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      ) : null}

      <aside
        aria-label="Primary navigation"
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-slate-200/90 flex flex-col transition-transform duration-200 ease-out lg:static lg:translate-x-0 lg:w-64 shrink-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand header */}
        <div className="h-16 px-5 border-b border-slate-200/80 flex items-center justify-between gap-3">
          <NavLink
            to="/"
            onClick={onClose}
            className="flex items-center gap-3 focus:outline-none"
          >
            <div className="h-9 w-9 rounded-xl bg-navy-950 flex items-center justify-center text-road-green shadow-xs">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-base font-bold text-navy-950 leading-tight tracking-tight">
                RoadGuard AI
              </p>
              <p className="text-[11px] font-medium text-slate-500 leading-tight">
                Road Damage Monitor
              </p>
            </div>
          </NavLink>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="p-1.5 rounded-lg text-slate-500 hover:text-navy-950 hover:bg-slate-100 lg:hidden cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Grouped navigation links */}
        <nav className="flex-1 overflow-y-auto px-3.5 py-5 space-y-6">
          {NAV_SECTIONS.map((section) => {
            const items = NAVIGATION_ITEMS.filter(
              (item) => item.section === section
            )
            return (
              <div key={section} className="space-y-1">
                <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {section}
                </p>
                {items.map((item) => {
                  const Icon = item.icon
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === '/'}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors duration-150 ${
                          isActive
                            ? 'bg-emerald-50 text-road-green-ink font-semibold border border-emerald-200/80 shadow-2xs'
                            : 'text-slate-600 font-medium hover:bg-slate-100/80 hover:text-navy-950 border border-transparent'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </NavLink>
                  )
                })}
              </div>
            )
          })}
        </nav>

        {/* Bottom context footer */}
        <div className="p-4 border-t border-slate-200/80">
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-navy-950">
              <MapPin className="w-3.5 h-3.5 text-road-green-ink shrink-0" />
              <span>Pilot Region: Kurnool, AP</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              {footerMessage}
            </p>
          </div>
        </div>
      </aside>
    </>
  )
}

export default Sidebar
