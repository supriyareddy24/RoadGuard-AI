/**
 * Reusable placeholder panel for modules awaiting backend or AI model integration.
 */
function EmptyStateCard({ icon: Icon, badge, title, description, action, className = '' }) {
  return (
    <section
      className={`rounded-2xl bg-white border border-slate-200/90 p-8 sm:p-10 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(15,23,42,0.03)] ${className}`}
    >
      <div className="max-w-lg mx-auto flex flex-col items-center gap-4">
        {Icon ? (
          <div className="h-12 w-12 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-road-green-ink">
            <Icon className="w-6 h-6" aria-hidden="true" />
          </div>
        ) : null}

        {badge ? (
          <span className="inline-flex items-center rounded-full bg-slate-100 border border-slate-200/80 px-3 py-1 text-xs font-medium text-slate-600">
            {badge}
          </span>
        ) : null}

        <div className="space-y-1.5">
          <h2 className="text-lg font-semibold text-navy-950">{title}</h2>
          <p className="text-sm text-slate-600 leading-relaxed">{description}</p>
        </div>

        {action ? <div className="pt-2">{action}</div> : null}
      </div>
    </section>
  )
}

export default EmptyStateCard
