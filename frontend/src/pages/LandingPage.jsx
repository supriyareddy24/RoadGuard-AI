import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  Camera,
  CheckCircle2,
  Cpu,
  MapPin,
  ScanSearch,
  ShieldCheck,
} from 'lucide-react'
import Button from '../components/Button'

function LandingPage() {
  const workflowSteps = [
    {
      step: '01',
      title: 'Upload Road Image',
      description:
        'Submit JPG, JPEG, or PNG road photographs from mobile devices or street inspections.',
      icon: Camera,
    },
    {
      step: '02',
      title: 'YOLO Pothole Inference',
      description:
        'A fine-tuned Ultralytics YOLO model (best.pt) locates potholes with bounding boxes and confidence scores.',
      icon: Cpu,
    },
    {
      step: '03',
      title: 'Monitor & Report',
      description:
        'Save verified detections in SQLite, log road damage reports, and inspect trends over time.',
      icon: BarChart3,
    },
  ]

  const keyHighlights = [
    'Automated pothole bounding-box visualization',
    'Per-detection confidence scoring without synthetic results',
    'Persistent SQLite detection history & prototype reporting',
    'Focused initially on road safety across Kurnool, Andhra Pradesh',
  ]

  return (
    <div className="min-h-screen bg-canvas text-navy-950 flex flex-col">
      {/* Standalone Public Navigation Bar */}
      <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/90">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 focus:outline-none">
            <div className="h-9 w-9 rounded-xl bg-navy-accent flex items-center justify-center text-road-green shadow-xs">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-base font-bold text-navy-950 leading-tight tracking-tight">
                RoadGuard AI
              </p>
              <p className="text-[11px] font-medium text-slate-500 leading-tight hidden sm:block">
                Road Damage Detection &amp; Monitoring
              </p>
            </div>
          </Link>

          <nav
            aria-label="Landing navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <Link
              to="/dashboard"
              className="hover:text-navy-950 transition-colors"
            >
              Dashboard
            </Link>
            <Link
              to="/detect"
              className="hover:text-navy-950 transition-colors"
            >
              Detect Potholes
            </Link>
            <Link
              to="/reports"
              className="hover:text-navy-950 transition-colors"
            >
              Road Reports
            </Link>
            <Link
              to="/about"
              className="hover:text-navy-950 transition-colors"
            >
              About Project
            </Link>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              to="/detect"
              variant="secondary"
              size="sm"
              className="hidden sm:inline-flex"
            >
              Detect
            </Button>
            <Button
              to="/dashboard"
              variant="primary"
              size="sm"
              icon={ArrowRight}
            >
              Open Dashboard
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 sm:px-6 lg:px-8 lg:py-12 space-y-10">
        {/* Hero Panel */}
        <section className="rounded-2xl bg-white border border-slate-200/90 p-6 sm:p-10 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_6px_18px_rgba(15,23,42,0.04)] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200/80 px-3 py-1 text-xs font-semibold text-road-green-ink">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>AI-Powered Road Damage Detection</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-bold text-navy-950 tracking-tight leading-tight">
              Detect potholes accurately and track road conditions in one place.
            </h1>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              RoadGuard AI combines a responsive React workspace, a Flask REST
              backend, and a YOLO object detection model trained on the RDD2022
              dataset to identify road surface damage quickly and transparently.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button to="/detect" variant="primary" size="lg" icon={ScanSearch}>
                Open Detection Workspace
              </Button>
              <Button to="/dashboard" variant="secondary" size="lg" icon={ArrowRight}>
                Open Dashboard
              </Button>
              <Button to="/about" variant="outline" size="lg">
                Architecture &amp; Tech Stack
              </Button>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-slate-50 border border-slate-200/90 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-navy-accent">
                Platform Capabilities
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-road-green-ink">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                Kurnool Pilot
              </span>
            </div>

            <ul className="space-y-3">
              {keyHighlights.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm text-slate-700"
                >
                  <CheckCircle2
                    className="w-4 h-4 text-road-green-ink mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* How It Works */}
        <section aria-label="How RoadGuard AI works" className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-navy-950">How It Works</h2>
            <p className="text-xs text-slate-500">
              End-to-end road inspection workflow from upload to monitoring
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {workflowSteps.map((item) => {
              const Icon = item.icon
              return (
                <article
                  key={item.step}
                  className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(15,23,42,0.03)] space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-road-green-ink">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-bold text-slate-400 tabular-nums">
                      STEP {item.step}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-semibold text-navy-950">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/80 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p className="font-medium text-navy-950">
            RoadGuard AI — Final-Year B.Tech Computer Science Project
          </p>
          <p>Pilot Region: Kurnool, Andhra Pradesh, India</p>
        </div>
      </footer>
    </div>
  )
}

export default LandingPage
