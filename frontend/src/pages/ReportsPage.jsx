import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  FileImage,
  FileWarning,
  MapPin,
  RefreshCw,
  Send,
  Upload,
  X,
} from 'lucide-react'
import Button from '../components/Button'
import EmptyStateCard from '../components/EmptyStateCard'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import { fetchReports, submitReport } from '../services/api'
import { formatDateTime, getStoredFilename } from '../utils/formatters'

const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png']
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png'])
const STATUS_FILTERS = ['All', 'Pending', 'Under Review', 'Resolved']

const STATUS_BADGE_CLASSES = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200/90',
  'Under Review': 'bg-sky-50 text-sky-800 border-sky-200/90',
  Resolved: 'bg-emerald-50 text-road-green-ink border-emerald-200/80',
}

function validateReportForm(values, imageFile) {
  const errors = {}
  const reporterName = values.reporter_name.trim()
  const location = values.location.trim()
  const description = values.description.trim()

  if (!reporterName) {
    errors.reporter_name = 'Reporter name is required.'
  } else if (reporterName.length < 2 || reporterName.length > 100) {
    errors.reporter_name = 'Reporter name must be between 2 and 100 characters.'
  }

  if (!location) {
    errors.location = 'Road location or area is required.'
  } else if (location.length < 3 || location.length > 200) {
    errors.location = 'Location must be between 3 and 200 characters.'
  }

  if (!description) {
    errors.description = 'Damage description is required.'
  } else if (description.length < 10 || description.length > 1000) {
    errors.description = 'Description must be between 10 and 1000 characters.'
  }

  if (imageFile) {
    const dotIndex = imageFile.name.lastIndexOf('.')
    const ext = dotIndex >= 0 ? imageFile.name.slice(dotIndex).toLowerCase() : ''
    const mimeValid = !imageFile.type || ALLOWED_MIME_TYPES.has(imageFile.type)

    if (!ALLOWED_EXTENSIONS.includes(ext) || !mimeValid) {
      errors.image = 'Please upload a valid JPG, JPEG, or PNG image.'
    } else if (imageFile.size === 0) {
      errors.image = 'The selected image file is empty.'
    } else if (imageFile.size > MAX_IMAGE_BYTES) {
      errors.image = 'Image size exceeds the 10 MB maximum limit.'
    }
  }

  return errors
}

function ReportsPage() {
  const fileInputRef = useRef(null)

  const [reports, setReports] = useState([])
  const [countsByStatus, setCountsByStatus] = useState({
    Pending: 0,
    'Under Review': 0,
    Resolved: 0,
  })
  const [activeStatus, setActiveStatus] = useState('All')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [formValues, setFormValues] = useState({
    reporter_name: '',
    location: '',
    description: '',
  })
  const [imageFile, setImageFile] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitSuccess, setSubmitSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loadReports = useCallback(
    async (signal, statusOverride = activeStatus) => {
      setLoading(true)
      setLoadError('')

      try {
        const statusParam = statusOverride === 'All' ? '' : statusOverride
        const data = await fetchReports({ status: statusParam, signal })
        setReports(data?.items || [])
        setCountsByStatus(
          data?.counts_by_status || {
            Pending: 0,
            'Under Review': 0,
            Resolved: 0,
          }
        )
      } catch (error) {
        if (error.name === 'AbortError') {
          return
        }
        setLoadError(
          error.message || 'Unable to load road reports from the Flask backend.'
        )
      } finally {
        setLoading(false)
      }
    },
    [activeStatus]
  )

  useEffect(() => {
    const controller = new AbortController()
    loadReports(controller.signal, activeStatus)
    return () => controller.abort()
  }, [activeStatus, loadReports])

  const handleFieldChange = (event) => {
    const { name, value } = event.target
    setFormValues((prev) => ({ ...prev, [name]: value }))
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    }
    if (submitError) setSubmitError('')
    if (submitSuccess) setSubmitSuccess('')
  }

  const handleImageChange = (event) => {
    const file = event.target.files?.[0] || null
    setImageFile(file)
    setFieldErrors((prev) => ({ ...prev, image: '' }))
    if (submitError) setSubmitError('')
    if (submitSuccess) setSubmitSuccess('')
  }

  const clearSelectedImage = () => {
    setImageFile(null)
    setFieldErrors((prev) => ({ ...prev, image: '' }))
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitError('')
    setSubmitSuccess('')

    const clientErrors = validateReportForm(formValues, imageFile)
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors)
      return
    }

    setFieldErrors({})
    setSubmitting(true)

    try {
      let payload
      if (imageFile) {
        const formData = new FormData()
        formData.append('reporter_name', formValues.reporter_name.trim())
        formData.append('location', formValues.location.trim())
        formData.append('description', formValues.description.trim())
        formData.append('image', imageFile)
        payload = formData
      } else {
        payload = {
          reporter_name: formValues.reporter_name.trim(),
          location: formValues.location.trim(),
          description: formValues.description.trim(),
        }
      }

      const response = await submitReport(payload)
      setSubmitSuccess(
        response?.message || 'Road damage report saved as a prototype record.'
      )
      setFormValues({ reporter_name: '', location: '', description: '' })
      clearSelectedImage()
      await loadReports(undefined, activeStatus)
    } catch (error) {
      const serverFieldErrors = error?.payload?.errors
      if (serverFieldErrors && typeof serverFieldErrors === 'object') {
        setFieldErrors(serverFieldErrors)
      }
      setSubmitError(
        error.message || 'Unable to submit the road damage report.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Community & Field Logging"
        title="Road Reports"
        description="Submit and track prototype road damage reports with road location, damage description, optional image attachment, and workflow status."
        actions={
          <Button
            variant="outline"
            icon={RefreshCw}
            onClick={() => loadReports(undefined, activeStatus)}
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Refresh Queue'}
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatCard
          label="Pending"
          value={loading ? '…' : String(countsByStatus.Pending ?? 0)}
          subtext="Awaiting initial review"
          statusLabel="SQLite Live"
          icon={Clock}
        />
        <StatCard
          label="Under Review"
          value={loading ? '…' : String(countsByStatus['Under Review'] ?? 0)}
          subtext="In inspection queue"
          statusLabel="SQLite Live"
          icon={Eye}
        />
        <StatCard
          label="Resolved"
          value={loading ? '…' : String(countsByStatus.Resolved ?? 0)}
          subtext="Marked addressed"
          statusLabel="SQLite Live"
          icon={CheckCircle2}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Report Submission Form */}
        <section className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(15,23,42,0.03)] space-y-5">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-navy-950">
              Submit Prototype Road Report
            </h2>
            <p className="text-xs text-slate-500">
              Saved directly to SQLite via POST /api/reports
            </p>
          </div>

          {submitSuccess ? (
            <div
              role="status"
              className="rounded-xl bg-emerald-50 border border-emerald-200/90 px-4 py-3 flex items-start gap-2.5 text-road-green-ink"
            >
              <CheckCircle2
                className="w-4 h-4 mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <p className="text-xs font-medium leading-relaxed">
                {submitSuccess}
              </p>
            </div>
          ) : null}

          {submitError ? (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 flex items-start gap-2.5 text-rose-800"
            >
              <AlertCircle
                className="w-4 h-4 text-rose-600 mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <p className="text-xs font-medium leading-relaxed">
                {submitError}
              </p>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="reporter_name"
                className="block text-xs font-medium text-slate-700"
              >
                Reporter Name <span className="text-rose-600">*</span>
              </label>
              <input
                id="reporter_name"
                name="reporter_name"
                type="text"
                value={formValues.reporter_name}
                onChange={handleFieldChange}
                placeholder="Your name (2–100 characters)"
                maxLength={100}
                className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-navy-950 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-road-green/60 ${
                  fieldErrors.reporter_name
                    ? 'border-rose-400'
                    : 'border-slate-200'
                }`}
              />
              {fieldErrors.reporter_name ? (
                <p className="text-xs text-rose-600">
                  {fieldErrors.reporter_name}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="location"
                className="block text-xs font-medium text-slate-700"
              >
                Road Location / Area <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <MapPin
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="location"
                  name="location"
                  type="text"
                  value={formValues.location}
                  onChange={handleFieldChange}
                  placeholder="e.g., Bellary Road, Kurnool"
                  maxLength={200}
                  className={`w-full rounded-xl border bg-white pl-10 pr-3.5 py-2.5 text-sm text-navy-950 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-road-green/60 ${
                    fieldErrors.location ? 'border-rose-400' : 'border-slate-200'
                  }`}
                />
              </div>
              {fieldErrors.location ? (
                <p className="text-xs text-rose-600">{fieldErrors.location}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="description"
                className="block text-xs font-medium text-slate-700"
              >
                Damage Description <span className="text-rose-600">*</span>
              </label>
              <textarea
                id="description"
                name="description"
                rows={3}
                value={formValues.description}
                onChange={handleFieldChange}
                placeholder="Describe pothole severity, lane position, and commuter risk (10–1000 characters)..."
                maxLength={1000}
                className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-navy-950 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-road-green/60 ${
                  fieldErrors.description
                    ? 'border-rose-400'
                    : 'border-slate-200'
                }`}
              />
              {fieldErrors.description ? (
                <p className="text-xs text-rose-600">
                  {fieldErrors.description}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="report-image"
                className="block text-xs font-medium text-slate-700"
              >
                Road Photo (Optional, JPG/PNG up to 10 MB)
              </label>
              <input
                ref={fileInputRef}
                id="report-image"
                type="file"
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                onChange={handleImageChange}
                className="hidden"
              />
              {!imageFile ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full rounded-xl border border-dashed border-slate-300 bg-slate-50/70 hover:bg-slate-100/70 px-3.5 py-2.5 text-xs font-medium text-slate-600 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-road-green-ink" />
                  <span>Attach Road Image (Optional)</span>
                </button>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileImage className="w-4 h-4 text-road-green-ink shrink-0" />
                    <span className="text-xs font-medium text-navy-950 truncate">
                      {imageFile.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={clearSelectedImage}
                    aria-label="Remove attached image"
                    className="p-1 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              {fieldErrors.image ? (
                <p className="text-xs text-rose-600">{fieldErrors.image}</p>
              ) : null}
            </div>

            <div className="rounded-xl bg-amber-50/70 border border-amber-200/80 px-3.5 py-2.5 text-[11px] text-amber-900 leading-relaxed">
              Prototype notice: Submitted records are stored locally in SQLite
              and are not automatically forwarded to municipal or government
              authorities.
            </div>

            <Button
              type="submit"
              variant="primary"
              icon={Send}
              disabled={submitting}
              className="w-full"
            >
              {submitting ? 'Submitting Report...' : 'Submit Prototype Report'}
            </Button>
          </form>
        </section>

        {/* Reports Queue */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl bg-white border border-slate-200/90 p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {STATUS_FILTERS.map((statusOption) => {
                const isSelected = activeStatus === statusOption
                return (
                  <button
                    key={statusOption}
                    type="button"
                    onClick={() => setActiveStatus(statusOption)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-navy-accent text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-navy-950'
                    }`}
                  >
                    {statusOption}
                  </button>
                )
              })}
            </div>
            <span className="text-xs text-slate-500 px-2">
              {reports.length} {reports.length === 1 ? 'record' : 'records'}
            </span>
          </div>

          {loadError ? (
            <div
              role="alert"
              className="rounded-2xl bg-amber-50/90 border border-amber-200/90 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-900"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold">
                    Unable to load road reports
                  </p>
                  <p className="text-xs text-amber-800/90">{loadError}</p>
                </div>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => loadReports(undefined, activeStatus)}
              >
                Retry
              </Button>
            </div>
          ) : loading ? (
            <div className="rounded-2xl bg-white border border-slate-200/90 p-10 text-center text-sm text-slate-500 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              Loading road damage reports from SQLite...
            </div>
          ) : reports.length === 0 ? (
            <EmptyStateCard
              icon={FileWarning}
              badge="0 Prototype Reports"
              title="No Road Damage Reports Logged"
              description={
                activeStatus === 'All'
                  ? 'No road damage reports exist in SQLite yet. Submit a prototype report using the form on the left to record one.'
                  : `No reports currently match the "${activeStatus}" status filter.`
              }
              action={
                activeStatus !== 'All' ? (
                  <Button
                    variant="secondary"
                    onClick={() => setActiveStatus('All')}
                  >
                    Show All Reports
                  </Button>
                ) : (
                  <Button to="/dashboard" variant="secondary">
                    Return to Overview
                  </Button>
                )
              }
            />
          ) : (
            <div className="space-y-3">
              {reports.map((report) => {
                const storedFilename = getStoredFilename(report.image_path)
                const statusBadge =
                  STATUS_BADGE_CLASSES[report.status] ||
                  'bg-slate-100 text-slate-700 border-slate-200'

                return (
                  <article
                    key={report.id}
                    className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(15,23,42,0.03)] space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 text-navy-950">
                          <MapPin className="w-4 h-4 text-road-green-ink shrink-0" />
                          <h3 className="text-sm font-semibold truncate">
                            {report.location}
                          </h3>
                        </div>
                        <p className="text-xs text-slate-500">
                          Reported by{' '}
                          <span className="font-medium text-slate-700">
                            {report.reporter_name}
                          </span>{' '}
                          • {formatDateTime(report.created_at)}
                        </p>
                      </div>

                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold shrink-0 ${statusBadge}`}
                      >
                        {report.status}
                      </span>
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed">
                      {report.description}
                    </p>

                    {storedFilename ? (
                      <div className="pt-1">
                        <span
                          title={report.image_path}
                          className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200/80 px-2.5 py-1 text-[11px] font-medium text-slate-700"
                        >
                          <FileImage
                            className="w-3.5 h-3.5 text-road-green-ink shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate max-w-[260px]">
                            Stored image: {storedFilename}
                          </span>
                        </span>
                      </div>
                    ) : null}
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ReportsPage
