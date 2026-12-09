import { useCallback, useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CircleDashed,
  FileWarning,
  Image,
  MapPin,
  RefreshCw,
  ScanSearch,
} from 'lucide-react'
import Button from '../components/Button'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import { NAVIGATION_ITEMS } from '../constants/navigation'
import { fetchAnalytics, fetchHistory } from '../services/api'
import { formatConfidence, formatDateTime } from '../utils/formatters'

function OverviewPage() {
  const outletContext = useOutletContext() || {}
  const healthState = outletContext.healthState || { status: 'offline', data: null }
  const refreshHealth = outletContext.refreshHealth

  const [analytics, setAnalytics] = useState(null)
  const [recentItems, setRecentItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  const loadDashboardData = useCallback(async (signal) => {
    setLoading(true)
    setErrorMessage('')

    try {
      const [analyticsRes, historyRes] = await Promise.all([
        fetchAnalytics({ signal }),
        fetchHistory({ limit: 5, signal }),
      ])
      setAnalytics(analyticsRes)
      setRecentItems(historyRes?.items || [])
    } catch (error) {
      if (error.name === 'AbortError') {
        return
      }
      setErrorMessage(
        error.message || 'Unable to load dashboard data from the Flask backend.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    loadDashboardData(controller.signal)
    return () => controller.abort()
  }, [loadDashboardData])

  const handleRefresh = () => {
    loadDashboardData()
    if (refreshHealth) {
      refreshHealth()
    }
  }

  const summary = analytics?.summary || {}
  const backendConnected = healthState.status === 'connected'
  const dbConnected = healthState.data?.database === 'connected'
  const aiLoaded = Boolean(healthState.data?.ai_model_loaded)

  const summaryStats = [
    {
      label: 'Images Analyzed',
      value: loading ? '…' : String(summary.total_images ?? 0),
      subtext: errorMessage
        ? 'Backend unavailable'
        : 'Total records in SQLite detections',
      statusLabel: errorMessage ? 'Offline' : 'Live SQLite',
      icon: Image,
    },
    {
      label: 'Potholes Detected',
      value: loading ? '…' : String(summary.total_potholes ?? 0),
      subtext: aiLoaded
        ? 'From trained YOLO predictions'
        : 'YOLO model pending Stage 4',
      statusLabel: aiLoaded ? 'Model Active' : 'Pending Model',
      icon: AlertTriangle,
    },
    {
      label: 'Road Reports',
      value: loading ? '…' : String(summary.total_reports ?? 0),
      subtext: 'Prototype records in SQLite',
      statusLabel: errorMessage ? 'Offline' : 'Live SQLite',
      icon: FileWarning,
    },
    {
      label: 'Avg. Confidence',
      value: loading ? '…' : formatConfidence(summary.average_confidence),
      subtext:
        summary.average_confidence !== null && summary.average_confidence !== undefined
          ? 'Computed across saved detections'
          : 'Populated after real detections',
      statusLabel:
        summary.average_confidence !== null && summary.average_confidence !== undefined
          ? 'Live Metric'
          : 'No Data',
      icon: Activity,
    },
  ]

  const pipelineReadiness = [
    { label: 'React + Vite Light UI', state: 'Ready', ready: true },
    {
      label: 'Flask REST API (/api/*)',
      state:
        healthState.status === 'checking'
          ? 'Checking'
          : backendConnected
          ? 'Connected'
          : 'Offline',
      ready: backendConnected,
    },
    {
      label: 'SQLite Persistence',
      state: dbConnected ? 'Connected' : backendConnected ? 'Error' : 'Offline',
      ready: dbConnected,
    },
    {
      label: 'YOLO Model (best.pt)',
      state: aiLoaded ? 'Loaded' : 'Pending',
      ready: aiLoaded,
    },
  ]

  const moduleCards = NAVIGATION_ITEMS.filter(
    (item) => item.path !== '/dashboard' && item.path !== '/'
  )

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Dashboard Overview"
        title="RoadGuard AI Monitoring Console"
        description="AI-powered road damage detection and monitoring workspace focused on Kurnool, Andhra Pradesh. Inspect live pipeline readiness and navigate across all operational modules."
        actions={
          <>
            <Button
              variant="outline"
              icon={RefreshCw}
              onClick={handleRefresh}
              disabled={loading}
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </Button>
            <Button to="/detect" variant="primary" icon={ScanSearch}>
              Open Detection Workspace
            </Button>
            <Button to="/" variant="secondary">
              View Landing Page
            </Button>
          </>
        }
      />

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl bg-amber-50/90 border border-amber-200/90 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-900"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle
              className="w-4 h-4 text-amber-600 mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold">
                Unable to reach Flask backend API
              </p>
              <p className="text-xs text-amber-800/90">{errorMessage}</p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={handleRefresh}>
            Retry Connection
          </Button>
        </div>
      ) : null}

      <section aria-label="System summary statistics">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {summaryStats.map((stat) => (
            <StatCard
              key={stat.label}
              label={stat.label}
              value={stat.value}
              subtext={stat.subtext}
              statusLabel={stat.statusLabel}
              icon={stat.icon}
            />
          ))}
        </div>
      </section>

      <section
        aria-label="Recent activity and pipeline status"
        className="grid grid-cols-1 xl:grid-cols-12 gap-5"
      >
        {/* Recent Activity Table */}
        <article className="xl:col-span-8 rounded-2xl bg-white border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(15,23,42,0.03)] overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-navy-950">
                Recent Detection Activity
              </h2>
              <p className="text-xs text-slate-500">
                Latest analyzed road images from SQLite history
              </p>
            </div>
            <Button to="/history" variant="outline" size="sm">
              View All
            </Button>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-6">Image</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Potholes</th>
                  <th className="py-3 px-4">Avg. Confidence</th>
                  <th className="py-3 px-6 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-12 px-6 text-center text-xs text-slate-500">
                      Loading recent detection records...
                    </td>
                  </tr>
                ) : recentItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 px-6 text-center">
                      <div className="max-w-sm mx-auto space-y-2">
                        <p className="text-sm font-medium text-navy-950">
                          No detection records available yet
                        </p>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          Real detection timestamps, bounding-box counts, and
                          confidence scores will appear here once YOLO road
                          inspections are saved to SQLite.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  recentItems.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-6 font-medium text-navy-950 max-w-[200px] truncate">
                        {item.original_filename}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {formatDateTime(item.created_at)}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-navy-950 tabular-nums">
                        {item.pothole_count}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 tabular-nums">
                        {formatConfidence(item.average_confidence)}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 text-[11px] font-medium text-road-green-ink">
                          Saved
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </article>

        {/* System Readiness Card */}
        <article className="xl:col-span-4 rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-navy-950">
                System Readiness
              </h2>
              <p className="text-xs text-slate-500">
                Current integration stage across stack layers
              </p>
            </div>

            <ul className="space-y-2.5">
              {pipelineReadiness.map((item) => (
                <li
                  key={item.label}
                  className="flex items-center justify-between gap-3 rounded-xl bg-slate-50/90 border border-slate-200/70 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {item.ready ? (
                      <CheckCircle2 className="w-4 h-4 text-road-green-ink shrink-0" />
                    ) : (
                      <CircleDashed className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span className="text-xs font-medium text-navy-950 truncate">
                      {item.label}
                    </span>
                  </div>
                  <span
                    className={`text-[11px] font-medium px-2 py-0.5 rounded-full shrink-0 ${
                      item.ready
                        ? 'bg-emerald-50 text-road-green-ink border border-emerald-200/80'
                        : 'bg-white text-slate-500 border border-slate-200'
                    }`}
                  >
                    {item.state}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 p-3.5 flex items-start gap-2.5">
            <MapPin className="w-4 h-4 text-road-green-ink mt-0.5 shrink-0" />
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-navy-950">
                Kurnool Road Safety Focus
              </p>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Designed for daily commuters, two-wheeler riders, and local
                road maintenance tracking.
              </p>
            </div>
          </div>
        </article>
      </section>

      <section aria-label="Application modules" className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-navy-950">
              Application Modules
            </h2>
            <p className="text-xs text-slate-500">
              Navigate directly to each RoadGuard AI workspace
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {moduleCards.map((moduleItem) => {
            const Icon = moduleItem.icon
            return (
              <article
                key={moduleItem.path}
                className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-5 transition-shadow duration-150 hover:shadow-[0_4px_16px_rgba(15,23,42,0.06)]"
              >
                <div className="space-y-3">
                  <div className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-road-green-ink">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-navy-950">
                      {moduleItem.label}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {moduleItem.description}
                    </p>
                  </div>
                </div>

                <div>
                  <Button
                    to={moduleItem.path}
                    variant="secondary"
                    size="sm"
                    icon={ArrowRight}
                  >
                    Open {moduleItem.label}
                  </Button>
                </div>
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
}

export default OverviewPage
