import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  Database,
  FileImage,
  Filter,
  History,
  RefreshCw,
  ScanSearch,
  Search,
  X,
} from 'lucide-react'
import Button from '../components/Button'
import EmptyStateCard from '../components/EmptyStateCard'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import { fetchHistory } from '../services/api'
import {
  formatConfidence,
  formatDateTime,
  getStoredFilename,
} from '../utils/formatters'

function HistoryPage() {
  const [records, setRecords] = useState([])
  const [totalCount, setTotalCount] = useState(0)
  const [searchInput, setSearchInput] = useState('')
  const [minPotholesInput, setMinPotholesInput] = useState('')
  const [appliedFilters, setAppliedFilters] = useState({
    search: '',
    minPotholes: '',
  })
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  const loadHistory = useCallback(
    async (signal, filters = appliedFilters) => {
      setLoading(true)
      setErrorMessage('')

      try {
        const data = await fetchHistory({
          search: filters.search,
          minPotholes: filters.minPotholes,
          signal,
        })
        setRecords(data?.items || [])
        setTotalCount(data?.total ?? 0)
      } catch (error) {
        if (error.name === 'AbortError') {
          return
        }
        setErrorMessage(
          error.message ||
            'Unable to load detection history from the Flask backend.'
        )
      } finally {
        setLoading(false)
      }
    },
    [appliedFilters]
  )

  useEffect(() => {
    const controller = new AbortController()
    loadHistory(controller.signal, appliedFilters)
    return () => controller.abort()
  }, [appliedFilters, loadHistory])

  const handleFilterSubmit = (event) => {
    event.preventDefault()
    setAppliedFilters({
      search: searchInput.trim(),
      minPotholes: minPotholesInput,
    })
  }

  const handleResetFilters = () => {
    setSearchInput('')
    setMinPotholesInput('')
    setAppliedFilters({ search: '', minPotholes: '' })
  }

  const hasActiveFilters =
    Boolean(appliedFilters.search) || appliedFilters.minPotholes !== ''

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Records Archive"
        title="Detection History"
        description="Browse, search, and filter saved pothole detection analyses stored in SQLite."
        actions={
          <>
            <Button
              variant="outline"
              icon={RefreshCw}
              onClick={() => loadHistory(undefined, appliedFilters)}
              disabled={loading}
            >
              {loading ? 'Loading...' : 'Refresh'}
            </Button>
            <Button to="/detect" variant="primary" icon={ScanSearch}>
              New Detection
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <StatCard
          label="Saved Detection Records"
          value={loading ? '…' : String(totalCount)}
          subtext={
            hasActiveFilters
              ? 'Matching active search/filter criteria'
              : 'Fetched directly from SQLite (/api/history)'
          }
          statusLabel={errorMessage ? 'Offline' : 'SQLite Live'}
          icon={Database}
        />
        <StatCard
          label="Search & Filtering"
          value={hasActiveFilters ? 'Filtered' : 'Active'}
          subtext="Filter by image filename, date, or minimum pothole count"
          statusLabel="Read-Only View"
          icon={History}
        />
      </div>

      {/* Filter Toolbar */}
      <form
        onSubmit={handleFilterSubmit}
        className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col md:flex-row items-stretch md:items-center gap-3"
      >
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by image filename or YYYY-MM-DD date..."
            aria-label="Search detection records"
            className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2 text-sm text-navy-950 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-road-green/60"
          />
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="min-potholes"
            className="text-xs font-medium text-slate-600 whitespace-nowrap"
          >
            Min Potholes:
          </label>
          <input
            id="min-potholes"
            type="number"
            min="0"
            value={minPotholesInput}
            onChange={(event) => setMinPotholesInput(event.target.value)}
            placeholder="Any"
            className="w-24 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-navy-950 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-road-green/60"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button type="submit" variant="primary" size="md" icon={Filter}>
            Apply Filter
          </Button>
          {hasActiveFilters ? (
            <Button
              type="button"
              variant="secondary"
              size="md"
              icon={X}
              onClick={handleResetFilters}
            >
              Clear
            </Button>
          ) : null}
        </div>
      </form>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl bg-amber-50/90 border border-amber-200/90 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-900"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold">
                Unable to load detection history
              </p>
              <p className="text-xs text-amber-800/90">{errorMessage}</p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => loadHistory(undefined, appliedFilters)}
          >
            Retry
          </Button>
        </div>
      ) : loading ? (
        <div className="rounded-2xl bg-white border border-slate-200/90 p-10 text-center text-sm text-slate-500 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          Loading detection history from SQLite...
        </div>
      ) : records.length === 0 ? (
        <EmptyStateCard
          icon={History}
          badge={`${totalCount} Stored Records`}
          title={
            hasActiveFilters
              ? 'No Matching Detection Records'
              : 'No Detection History Yet'
          }
          description={
            hasActiveFilters
              ? 'No records matched your current search or minimum-pothole filter. Clear filters to view all saved analyses.'
              : 'Real uploaded images, annotated filenames, timestamps, and YOLO confidence scores from SQLite (/api/history) will appear here once YOLO detection is connected.'
          }
          action={
            hasActiveFilters ? (
              <Button variant="secondary" onClick={handleResetFilters}>
                Clear Filters
              </Button>
            ) : (
              <Button to="/dashboard" variant="secondary">
                Return to Overview
              </Button>
            )
          }
        />
      ) : (
        <section className="rounded-2xl bg-white border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(15,23,42,0.03)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-6">ID</th>
                  <th className="py-3.5 px-4">Original Image</th>
                  <th className="py-3.5 px-4">Potholes</th>
                  <th className="py-3.5 px-4">Avg. Confidence</th>
                  <th className="py-3.5 px-4">Annotated File</th>
                  <th className="py-3.5 px-6 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {records.map((item) => {
                  const annotatedName = getStoredFilename(
                    item.annotated_image_path
                  )
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-6 text-xs font-medium text-slate-500 tabular-nums">
                        #{item.id}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-navy-950 max-w-[220px] truncate">
                        {item.original_filename}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-navy-950 tabular-nums">
                        {item.pothole_count}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 tabular-nums">
                        {formatConfidence(item.average_confidence)}
                      </td>
                      <td className="py-3.5 px-4">
                        {annotatedName ? (
                          <span
                            title={item.annotated_image_path}
                            className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
                          >
                            <FileImage className="w-3 h-3 text-road-green-ink shrink-0" />
                            <span className="truncate max-w-[180px]">
                              {annotatedName}
                            </span>
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-6 text-xs text-slate-600 text-right whitespace-nowrap">
                        {formatDateTime(item.created_at)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}

export default HistoryPage
