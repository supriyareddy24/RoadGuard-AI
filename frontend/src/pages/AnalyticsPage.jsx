import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  BarChart3,
  PieChart,
  RefreshCw,
  TrendingUp,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import Button from '../components/Button'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import { fetchAnalytics } from '../services/api'
import { formatConfidence } from '../utils/formatters'

function ChartEmptyState({ icon: Icon, title, description }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 h-60 flex flex-col items-center justify-center p-6 text-center gap-3">
      <div className="h-10 w-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-road-green-ink">
        <Icon className="w-5 h-5" aria-hidden="true" />
      </div>
      <div className="space-y-1 max-w-xs">
        <p className="text-sm font-medium text-navy-950">{title}</p>
        <p className="text-xs text-slate-500 leading-relaxed">{description}</p>
      </div>
    </div>
  )
}

function AnalyticsPage() {
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  const loadAnalytics = useCallback(async (signal) => {
    setLoading(true)
    setErrorMessage('')

    try {
      const data = await fetchAnalytics({ signal })
      setAnalytics(data)
    } catch (error) {
      if (error.name === 'AbortError') {
        return
      }
      setErrorMessage(
        error.message || 'Unable to load analytics from the Flask backend.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    loadAnalytics(controller.signal)
    return () => controller.abort()
  }, [loadAnalytics])

  const summary = analytics?.summary || {}
  const dailyDetections = analytics?.daily_detections || []
  const confidenceDistribution = analytics?.confidence_distribution || []
  const reportStatusCounts = analytics?.report_status_counts || {
    Pending: 0,
    'Under Review': 0,
    Resolved: 0,
  }

  const reportStatusData = [
    { status: 'Pending', count: reportStatusCounts.Pending ?? 0 },
    { status: 'Under Review', count: reportStatusCounts['Under Review'] ?? 0 },
    { status: 'Resolved', count: reportStatusCounts.Resolved ?? 0 },
  ]

  const hasConfidenceData = confidenceDistribution.some((item) => item.count > 0)
  const hasReportData = (summary.total_reports ?? 0) > 0

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Data Insights"
        title="Analytics"
        description="Daily detection statistics, pothole trends, confidence distributions, and road report breakdowns backed strictly by SQLite records."
        actions={
          <>
            <Button
              variant="outline"
              icon={RefreshCw}
              onClick={() => loadAnalytics()}
              disabled={loading}
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </Button>
            <Button to="/history" variant="secondary">
              Detection History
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
                Unable to load analytics data
              </p>
              <p className="text-xs text-amber-800/90">{errorMessage}</p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => loadAnalytics()}>
            Retry
          </Button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatCard
          label="Total Images & Potholes"
          value={
            loading
              ? '…'
              : `${summary.total_images ?? 0} / ${summary.total_potholes ?? 0}`
          }
          subtext="Images analyzed / potholes detected"
          statusLabel={errorMessage ? 'Offline' : 'SQLite Live'}
          icon={TrendingUp}
        />
        <StatCard
          label="Avg. YOLO Confidence"
          value={loading ? '…' : formatConfidence(summary.average_confidence)}
          subtext="Computed from saved detections"
          statusLabel={
            summary.average_confidence !== null &&
            summary.average_confidence !== undefined
              ? 'Live Metric'
              : 'No Data'
          }
          icon={BarChart3}
        />
        <StatCard
          label="Total Road Reports"
          value={loading ? '…' : String(summary.total_reports ?? 0)}
          subtext="Prototype reports in SQLite"
          statusLabel={errorMessage ? 'Offline' : 'SQLite Live'}
          icon={PieChart}
        />
      </div>

      {/* Recharts Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Detections Chart */}
        <section className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(15,23,42,0.03)] space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="text-base font-semibold text-navy-950">
                Daily Detection Statistics
              </h2>
              <p className="text-xs text-slate-500">
                Images analyzed and potholes detected per day
              </p>
            </div>
            <span className="inline-flex items-center rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
              {dailyDetections.length} days
            </span>
          </div>

          {loading ? (
            <div className="h-60 flex items-center justify-center text-xs text-slate-500">
              Loading daily detection statistics...
            </div>
          ) : dailyDetections.length === 0 ? (
            <ChartEmptyState
              icon={TrendingUp}
              title="No Detection Records Yet"
              description="Daily image and pothole counts will plot automatically once YOLO detections are saved to SQLite."
            />
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyDetections}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                  />
                  <Tooltip />
                  <Bar
                    dataKey="images_analyzed"
                    name="Images Analyzed"
                    fill="#172B4D"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="potholes_detected"
                    name="Potholes Detected"
                    fill="#36C98F"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Confidence Distribution Chart */}
        <section className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(15,23,42,0.03)] space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="text-base font-semibold text-navy-950">
                Confidence Score Distribution
              </h2>
              <p className="text-xs text-slate-500">
                Breakdown of YOLO average confidence ranges
              </p>
            </div>
            <span className="inline-flex items-center rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
              SQLite Buckets
            </span>
          </div>

          {loading ? (
            <div className="h-60 flex items-center justify-center text-xs text-slate-500">
              Loading confidence distribution...
            </div>
          ) : !hasConfidenceData ? (
            <ChartEmptyState
              icon={BarChart3}
              title="No Confidence Scores Recorded"
              description="Confidence distribution buckets (0–50%, 50–70%, 70–85%, 85–100%) will populate from real YOLO outputs."
            />
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={confidenceDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="range"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                  />
                  <Tooltip />
                  <Bar
                    dataKey="count"
                    name="Detections"
                    fill="#36C98F"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Road Reports Status Breakdown */}
      <section className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(15,23,42,0.03)] space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-base font-semibold text-navy-950">
              Prototype Road Reports by Status
            </h2>
            <p className="text-xs text-slate-500">
              Live SQLite breakdown across Pending, Under Review, and Resolved
            </p>
          </div>
          <Button to="/reports" variant="outline" size="sm">
            Open Reports
          </Button>
        </div>

        {loading ? (
          <div className="h-60 flex items-center justify-center text-xs text-slate-500">
            Loading road report metrics...
          </div>
        ) : !hasReportData ? (
          <ChartEmptyState
            icon={PieChart}
            title="No Road Reports Logged Yet"
            description="Status counts will appear here once prototype road damage reports are saved in SQLite."
          />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={reportStatusData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="status"
                  tick={{ fontSize: 12, fill: '#64748b' }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                />
                <Tooltip />
                <Bar
                  dataKey="count"
                  name="Reports"
                  fill="#172B4D"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  )
}

export default AnalyticsPage
