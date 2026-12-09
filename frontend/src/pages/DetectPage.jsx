import { useEffect, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileImage,
  ImageUp,
  Loader2,
  RefreshCw,
  ScanSearch,
  ServerOff,
  Trash2,
  Upload,
} from 'lucide-react'
import Button from '../components/Button'
import PageHeader from '../components/PageHeader'
import { buildUploadUrl, detectImage } from '../services/api'
import { formatConfidence, getStoredFilename } from '../utils/formatters'

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png']
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png'])

function formatFileSize(bytes) {
  if (bytes < 1024) {
    return `${bytes} B`
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function getFileExtension(filename) {
  const dotIndex = filename.lastIndexOf('.')
  return dotIndex >= 0 ? filename.slice(dotIndex).toLowerCase() : ''
}

function validateImageFile(file) {
  if (!file) {
    return 'No file was selected.'
  }

  const extension = getFileExtension(file.name)
  const hasValidExtension = ALLOWED_EXTENSIONS.includes(extension)
  const hasValidMime = !file.type || ALLOWED_MIME_TYPES.has(file.type)

  if (!hasValidExtension || !hasValidMime) {
    const label = extension || file.type || 'unknown format'
    return `Unsupported file format (${label}). Please upload a JPG, JPEG, or PNG image.`
  }

  if (file.size === 0) {
    return 'The selected file is empty. Please choose a valid JPG, JPEG, or PNG image.'
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File size (${formatFileSize(file.size)}) exceeds the 10 MB maximum limit. Please choose a smaller image.`
  }

  return null
}

function normalizeDetectionError(error) {
  if (error.status === 503) {
    const reason = error?.payload?.reason
    return {
      kind: 'model_unavailable',
      title: 'YOLO AI model is not installed or loaded yet (HTTP 503)',
      message:
        reason ||
        error.message ||
        'Ultralytics, PyTorch, or trained weights (best.pt) are unavailable on the backend.',
    }
  }

  if (error.status === 400 || error.status === 413) {
    return {
      kind: 'validation',
      title: `Invalid image upload (HTTP ${error.status})`,
      message:
        error.message || 'The uploaded image did not pass backend validation.',
    }
  }

  if (error.status) {
    return {
      kind: 'server',
      title: `Detection request failed (HTTP ${error.status})`,
      message:
        error.message || 'An unexpected error occurred on the Flask backend.',
    }
  }

  return {
    kind: 'network',
    title: 'Unable to connect to the Flask backend',
    message:
      error.message === 'Failed to fetch'
        ? 'Network error while reaching /api/detect. Make sure backend/app.py is running.'
        : error.message ||
          'Network error occurred while sending the image for detection.',
  }
}

function DetectPage() {
  const outletContext = useOutletContext() || {}
  const healthState = outletContext.healthState || { status: 'offline', data: null }

  const fileInputRef = useRef(null)
  const abortControllerRef = useRef(null)

  const [selectedImage, setSelectedImage] = useState(null)
  const [validationError, setValidationError] = useState('')
  const [isDragging, setIsDragging] = useState(false)

  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [detectionResult, setDetectionResult] = useState(null)
  const [apiError, setApiError] = useState(null)
  const [annotatedImageError, setAnnotatedImageError] = useState(false)

  useEffect(() => {
    return () => {
      if (selectedImage?.previewUrl) {
        URL.revokeObjectURL(selectedImage.previewUrl)
      }
    }
  }, [selectedImage])

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [])

  const abortPendingRequest = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
    setIsAnalyzing(false)
  }

  const handleFileSelection = (file) => {
    if (!file) return

    const fileError = validateImageFile(file)
    if (fileError) {
      setValidationError(fileError)
      return
    }

    abortPendingRequest()

    const previewUrl = URL.createObjectURL(file)
    const extensionLabel = getFileExtension(file.name)
      .replace('.', '')
      .toUpperCase()

    setValidationError('')
    setDetectionResult(null)
    setApiError(null)
    setAnnotatedImageError(false)
    setSelectedImage({
      file,
      name: file.name,
      size: file.size,
      formattedSize: formatFileSize(file.size),
      formatLabel: extensionLabel || 'IMAGE',
      previewUrl,
    })
  }

  const handleInputChange = (event) => {
    const file = event.target.files?.[0]
    handleFileSelection(file)
    // Allow re-selecting the same file after removal or error.
    event.target.value = ''
  }

  const openFilePicker = () => {
    fileInputRef.current?.click()
  }

  const handleRemoveImage = () => {
    abortPendingRequest()
    setSelectedImage(null)
    setValidationError('')
    setDetectionResult(null)
    setApiError(null)
    setAnnotatedImageError(false)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleDragOver = (event) => {
    event.preventDefault()
    event.stopPropagation()
    if (!isDragging) {
      setIsDragging(true)
    }
  }

  const handleDragLeave = (event) => {
    event.preventDefault()
    event.stopPropagation()
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setIsDragging(false)
    }
  }

  const handleDrop = (event) => {
    event.preventDefault()
    event.stopPropagation()
    setIsDragging(false)

    const droppedFile = event.dataTransfer?.files?.[0]
    handleFileSelection(droppedFile)
  }

  const handleAnalyzeImage = async () => {
    if (!selectedImage?.file || isAnalyzing) {
      return
    }

    abortPendingRequest()
    const controller = new AbortController()
    abortControllerRef.current = controller

    setIsAnalyzing(true)
    setDetectionResult(null)
    setApiError(null)
    setAnnotatedImageError(false)

    try {
      const response = await detectImage(selectedImage.file, {
        signal: controller.signal,
      })

      if (
        !response ||
        typeof response !== 'object' ||
        typeof response.pothole_count !== 'number'
      ) {
        setApiError({
          kind: 'unexpected',
          title: 'Unexpected detection response',
          message:
            'The backend returned an invalid response format instead of detection results.',
        })
        return
      }

      setDetectionResult(response)
    } catch (error) {
      if (error.name === 'AbortError') {
        return
      }
      setApiError(normalizeDetectionError(error))
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null
      }
      setIsAnalyzing(false)
    }
  }

  const annotatedSource =
    detectionResult?.annotated_image_url ||
    detectionResult?.annotated_image_path ||
    ''
  const annotatedImageUrl = buildUploadUrl(annotatedSource)
  const downloadImageUrl = buildUploadUrl(annotatedSource, { download: true })
  const downloadFilename =
    getStoredFilename(detectionResult?.annotated_image_path) ||
    `annotated_${selectedImage?.name || 'road_detection.jpg'}`

  const backendConnected = healthState.status === 'connected'
  const aiModelReady = Boolean(healthState.data?.ai_model_loaded)
  const healthAiReason = healthState.data?.ai_status?.reason

  const detectionsList = Array.isArray(detectionResult?.detections)
    ? detectionResult.detections
    : []

  const showPrecheckModelNotice =
    !apiError &&
    !detectionResult &&
    !isAnalyzing &&
    (healthState.status === 'offline' || (backendConnected && !aiModelReady))

  let aiServiceBadge = 'Offline'
  let aiServiceColor = 'text-amber-700'
  if (isAnalyzing) {
    aiServiceBadge = 'Running...'
    aiServiceColor = 'text-navy-accent'
  } else if (apiError?.kind === 'model_unavailable') {
    aiServiceBadge = 'Model Not Loaded'
    aiServiceColor = 'text-amber-700'
  } else if (backendConnected && aiModelReady) {
    aiServiceBadge = 'Model Ready'
    aiServiceColor = 'text-road-green-ink'
  } else if (backendConnected && !aiModelReady) {
    aiServiceBadge = 'Model Not Installed'
    aiServiceColor = 'text-amber-700'
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="AI Inspection Module"
        title="Detect Potholes"
        description="Upload a road surface image (JPG, JPEG, or PNG up to 10 MB) to run real YOLO pothole detection via the Flask backend."
        actions={
          <Button to="/history" variant="secondary">
            View History
          </Button>
        }
      />

      <input
        ref={fileInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        onChange={handleInputChange}
        aria-label="Upload road image"
        className="hidden"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Road Image Upload & Controls */}
        <section
          aria-label="Road image upload"
          className="lg:col-span-6 rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(15,23,42,0.03)] space-y-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-navy-950">
                Road Image Input
              </h2>
              <p className="text-xs text-slate-500">
                Accepted formats: JPG, JPEG, PNG • Maximum size: 10 MB
              </p>
            </div>
            {selectedImage ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-road-green-ink shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                Image Ready
              </span>
            ) : null}
          </div>

          {validationError ? (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 flex items-start gap-2.5 text-rose-800"
            >
              <AlertCircle
                className="w-4 h-4 text-rose-600 mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <p className="text-xs font-medium leading-relaxed">
                {validationError}
              </p>
            </div>
          ) : null}

          {!selectedImage ? (
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`rounded-2xl border-2 border-dashed p-8 sm:p-10 text-center flex flex-col items-center justify-center gap-4 min-h-[300px] transition-colors duration-150 ${
                isDragging
                  ? 'border-road-green bg-emerald-50/60'
                  : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
              }`}
            >
              <div className="h-12 w-12 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-road-green-ink">
                <ImageUp className="w-6 h-6" aria-hidden="true" />
              </div>

              <div className="space-y-1 max-w-sm">
                <p className="text-sm font-semibold text-navy-950">
                  {isDragging
                    ? 'Drop your road image here'
                    : 'Drag and drop a road image here'}
                </p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Select a clear road photograph in JPG, JPEG, or PNG format up
                  to 10 MB.
                </p>
              </div>

              <Button
                variant="primary"
                icon={Upload}
                onClick={openFilePicker}
              >
                Browse Files
              </Button>
            </div>
          ) : (
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`space-y-4 rounded-2xl border p-4 transition-colors duration-150 ${
                isDragging
                  ? 'border-road-green bg-emerald-50/40'
                  : 'border-slate-200/80 bg-slate-50/60'
              }`}
            >
              <div className="rounded-xl bg-white border border-slate-200/80 overflow-hidden flex items-center justify-center p-2">
                <img
                  src={selectedImage.previewUrl}
                  alt={`Preview of ${selectedImage.name}`}
                  className="max-h-72 w-full object-contain rounded-lg"
                />
              </div>

              <div className="rounded-xl bg-white border border-slate-200/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-lg bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-road-green-ink shrink-0">
                    <FileImage className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p
                      title={selectedImage.name}
                      className="text-sm font-semibold text-navy-950 truncate"
                    >
                      {selectedImage.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {selectedImage.formatLabel} • {selectedImage.formattedSize}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={RefreshCw}
                    onClick={openFilePicker}
                    disabled={isAnalyzing}
                  >
                    Replace
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    icon={Trash2}
                    onClick={handleRemoveImage}
                    disabled={isAnalyzing}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              {!selectedImage
                ? 'Select a JPG, JPEG, or PNG image to enable detection.'
                : isAnalyzing
                ? 'Sending image to POST /api/detect...'
                : 'Ready to send image to Flask YOLO detection API.'}
            </p>
            <Button
              variant="primary"
              icon={isAnalyzing ? Loader2 : ScanSearch}
              disabled={!selectedImage || isAnalyzing}
              onClick={handleAnalyzeImage}
            >
              {isAnalyzing ? 'Analyzing...' : 'Analyze Image'}
            </Button>
          </div>
        </section>

        {/* Right Column: Detection Results Panel */}
        <section
          aria-label="Detection results"
          className="lg:col-span-6 rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(15,23,42,0.03)] space-y-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-navy-950">
                Detection Results
              </h2>
              <p className="text-xs text-slate-500">
                Bounding boxes and confidence scores from YOLO inference
              </p>
            </div>
            {annotatedImageUrl ? (
              <a
                href={downloadImageUrl}
                download={downloadFilename}
                className="inline-flex items-center justify-center font-medium transition-all duration-150 px-3 py-1.5 text-xs gap-1.5 rounded-lg bg-white text-navy-950 border border-slate-200/90 hover:bg-slate-50 hover:border-slate-300 shadow-2xs"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Download</span>
              </a>
            ) : (
              <Button variant="outline" size="sm" icon={Download} disabled>
                Download
              </Button>
            )}
          </div>

          {apiError ? (
            <div
              role="alert"
              className={`rounded-xl border px-4 py-3 flex items-start gap-2.5 ${
                apiError.kind === 'model_unavailable'
                  ? 'bg-amber-50/90 border-amber-200/90 text-amber-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              {apiError.kind === 'model_unavailable' ? (
                <ServerOff
                  className="w-4 h-4 text-amber-600 mt-0.5 shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <AlertCircle
                  className="w-4 h-4 text-rose-600 mt-0.5 shrink-0"
                  aria-hidden="true"
                />
              )}
              <div className="space-y-0.5">
                <p className="text-xs font-semibold">{apiError.title}</p>
                <p className="text-[11px] leading-relaxed opacity-90">
                  {apiError.message}
                </p>
              </div>
            </div>
          ) : showPrecheckModelNotice ? (
            <div className="rounded-xl bg-amber-50/80 border border-amber-200/90 px-4 py-3 flex items-start gap-2.5 text-amber-900">
              <ServerOff
                className="w-4 h-4 text-amber-600 mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <p className="text-xs font-semibold">
                  {healthState.status === 'offline'
                    ? 'Flask backend is currently offline.'
                    : 'YOLO AI model is not installed or loaded yet.'}
                </p>
                <p className="text-[11px] text-amber-800/90 leading-relaxed">
                  {healthState.status === 'offline'
                    ? 'Start backend/app.py to connect /api/detect. No simulated or fake detections are shown.'
                    : healthAiReason ||
                      'Install CPU PyTorch/Ultralytics and place trained best.pt in ai/weights/best.pt to run real inference.'}
                </p>
              </div>
            </div>
          ) : null}

          {isAnalyzing ? (
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-8 sm:p-10 text-center flex flex-col items-center justify-center gap-4 min-h-[260px]">
              <div className="h-12 w-12 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-road-green-ink">
                <Loader2
                  className="w-6 h-6 animate-spin"
                  aria-hidden="true"
                />
              </div>
              <div className="space-y-1 max-w-sm">
                <p className="text-sm font-semibold text-navy-950">
                  Running YOLO Detection...
                </p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Uploading{' '}
                  <span className="font-medium text-navy-950">
                    {selectedImage?.name}
                  </span>{' '}
                  to the Flask backend and waiting for genuine model output.
                </p>
              </div>
            </div>
          ) : detectionResult ? (
            <div className="space-y-4">
              {annotatedImageUrl && !annotatedImageError ? (
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3 flex items-center justify-center overflow-hidden">
                  <img
                    src={annotatedImageUrl}
                    alt={`Annotated YOLO detection result for ${
                      detectionResult.item?.original_filename ||
                      selectedImage?.name ||
                      'road image'
                    }`}
                    onError={() => setAnnotatedImageError(true)}
                    className="max-h-72 w-full object-contain rounded-xl bg-white"
                  />
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 text-center">
                  Annotated image could not be loaded from {annotatedImageUrl}.
                </div>
              )}

              {detectionsList.length > 0 ? (
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-2">
                  <p className="text-xs font-semibold text-navy-950">
                    Detected Bounding Boxes ({detectionsList.length})
                  </p>
                  <ul className="space-y-1.5 max-h-40 overflow-y-auto">
                    {detectionsList.map((det, index) => (
                      <li
                        key={`${index}-${det.bbox?.join('-')}`}
                        className="rounded-lg bg-white border border-slate-200/80 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-emerald-50 text-[11px] font-semibold text-road-green-ink shrink-0">
                            {index + 1}
                          </span>
                          <span className="font-medium text-navy-950 capitalize">
                            {det.class_name || 'pothole'}
                          </span>
                          {Array.isArray(det.bbox) ? (
                            <span className="text-[11px] text-slate-400 truncate">
                              [{det.bbox.join(', ')}]
                            </span>
                          ) : null}
                        </div>
                        <span className="font-semibold text-road-green-ink tabular-nums shrink-0">
                          {formatConfidence(det.confidence)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="rounded-xl bg-emerald-50/60 border border-emerald-200/80 px-4 py-3 text-xs text-road-green-ink font-medium">
                  Inference complete: 0 potholes were detected above the confidence threshold.
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-8 sm:p-10 text-center flex flex-col items-center justify-center gap-4 min-h-[240px]">
              <div className="h-12 w-12 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-500">
                <ScanSearch className="w-6 h-6" aria-hidden="true" />
              </div>

              {!selectedImage ? (
                <div className="space-y-1 max-w-sm">
                  <p className="text-sm font-semibold text-navy-950">
                    No Image Selected
                  </p>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Choose or drop a road image in the upload panel on the left
                    to run YOLO pothole detection.
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5 max-w-sm">
                  <p className="text-sm font-semibold text-navy-950">
                    Image Staged — Click Analyze Image
                  </p>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    <span className="font-medium text-navy-950">
                      {selectedImage.name}
                    </span>{' '}
                    ({selectedImage.formattedSize}) is validated and ready for
                    detection via POST /api/detect.
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100">
            <div className="rounded-xl bg-slate-50 border border-slate-200/70 px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-slate-500">
                Potholes Found
              </p>
              <p className="text-lg font-bold text-navy-950 tabular-nums">
                {detectionResult ? String(detectionResult.pothole_count) : '—'}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/70 px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-slate-500">
                Avg. Confidence
              </p>
              <p className="text-lg font-bold text-navy-950 tabular-nums">
                {detectionResult
                  ? formatConfidence(detectionResult.average_confidence)
                  : '—'}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/70 px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-slate-500">
                AI Service
              </p>
              <p className={`text-sm font-semibold pt-0.5 ${aiServiceColor}`}>
                {aiServiceBadge}
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

export default DetectPage
