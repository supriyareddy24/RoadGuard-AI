import { Cpu, Database, Layers, MapPin, ShieldCheck } from 'lucide-react'
import Button from '../components/Button'
import PageHeader from '../components/PageHeader'

function AboutPage() {
  const stackSections = [
    {
      title: 'Frontend Stack',
      icon: Layers,
      items: [
        'React.js + Vite (JavaScript)',
        'Tailwind CSS v4',
        'React Router',
        'Lucide React & Recharts',
      ],
    },
    {
      title: 'Backend & Storage',
      icon: Database,
      items: [
        'Python Flask REST API',
        'Flask-CORS',
        'SQLite relational database',
        'Validated image upload handling',
      ],
    },
    {
      title: 'AI & Computer Vision',
      icon: Cpu,
      items: [
        'YOLO object detection (Ultralytics + PyTorch)',
        'OpenCV & NumPy image processing',
        'Trained on RDD2022 road damage dataset',
        'Model weights exported as best.pt',
      ],
    },
  ]

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Final-Year B.Tech Project"
        title="About RoadGuard AI"
        description="AI-Powered Road Damage Detection and Monitoring System designed to improve road safety awareness and damage tracking."
        actions={
          <Button to="/dashboard" variant="primary">
            Go to Overview
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl bg-white border border-slate-200/90 p-6 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(15,23,42,0.03)]">
          <div className="flex items-center gap-2.5 text-road-green-ink">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-navy-950">
              Problem &amp; Objective
            </h2>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Unrepaired potholes pose daily safety risks for two-wheeler riders,
            commuters, delivery workers, and pedestrians. RoadGuard AI provides
            automated pothole detection with bounding boxes, confidence scores,
            persistent detection history, and prototype damage reporting.
          </p>
        </section>

        <section className="rounded-2xl bg-white border border-slate-200/90 p-6 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(15,23,42,0.03)]">
          <div className="flex items-center gap-2.5 text-road-green-ink">
            <MapPin className="w-5 h-5" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-navy-950">
              Regional Focus: Kurnool
            </h2>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            The initial deployment focus is Kurnool, Andhra Pradesh, India,
            giving local communities and road maintenance teams a clear
            prototype dashboard to log and monitor road surface hazards.
          </p>
        </section>
      </div>

      <section aria-label="Technology stack" className="space-y-4">
        <h2 className="text-lg font-semibold text-navy-950">
          Planned Technology Stack
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {stackSections.map((group) => {
            const Icon = group.icon
            return (
              <article
                key={group.title}
                className="rounded-2xl bg-white border border-slate-200/90 p-5 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(15,23,42,0.03)]"
              >
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-road-green-ink">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold text-navy-950">
                    {group.title}
                  </h3>
                </div>
                <ul className="space-y-1.5 text-sm text-slate-600">
                  {group.items.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span
                        className="mt-1.5 h-1.5 w-1.5 rounded-full bg-road-green shrink-0"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
}

export default AboutPage
