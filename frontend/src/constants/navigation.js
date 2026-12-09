import {
  BarChart3,
  Compass,
  FileWarning,
  History,
  Info,
  LayoutDashboard,
  ScanSearch,
} from 'lucide-react'

export const NAVIGATION_ITEMS = [
  {
    path: '/dashboard',
    label: 'Overview',
    section: 'Workspace',
    description: 'Operational summary, pipeline readiness, and module shortcuts',
    icon: LayoutDashboard,
  },
  {
    path: '/detect',
    label: 'Detect Potholes',
    section: 'Workspace',
    description: 'Upload road imagery for YOLO pothole detection and scoring',
    icon: ScanSearch,
  },
  {
    path: '/history',
    label: 'Detection History',
    section: 'Workspace',
    description: 'Saved road image analyses and bounding-box records',
    icon: History,
  },
  {
    path: '/reports',
    label: 'Road Reports',
    section: 'Workspace',
    description: 'Prototype community road damage reports and status tracking',
    icon: FileWarning,
  },
  {
    path: '/analytics',
    label: 'Analytics',
    section: 'Workspace',
    description: 'Database-backed detection trends and reporting metrics',
    icon: BarChart3,
  },
  {
    path: '/',
    label: 'Landing Page',
    section: 'System',
    description: 'Public-facing product overview, workflow, and key features',
    icon: Compass,
  },
  {
    path: '/about',
    label: 'About Project',
    section: 'System',
    description: 'Project scope, Kurnool focus, and architecture stack',
    icon: Info,
  },
]
