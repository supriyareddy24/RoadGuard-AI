/**
 * Reusable KPI / summary statistic card for dashboard and module views.
 */
function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  statusLabel,
  className = '',
}) {
  return (
    <article
      className={`rounded-2xl bg-white border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-4 transition-shadow duration-150 hover:shadow-[0_2px_6px_rgba(15,23,42,0.06),0_8px_20px_rgba(15,23,42,0.04)] ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            {label}
          </p>
          <p className="text-3xl font-bold text-navy-950 tracking-tight tabular-nums">
            {value}
          </p>
        </div>
        {Icon ? (
          <div className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-road-green-ink shrink-0">
            <Icon className="w-5 h-5" aria-hidden="true" />
          </div>
        ) : null}
      </div>

      {(subtext || statusLabel) && (
        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
          <span className="text-xs text-slate-500">{subtext}</span>
          {statusLabel ? (
            <span className="inline-flex items-center rounded-full bg-slate-100 border border-slate-200/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 shrink-0">
              {statusLabel}
            </span>
          ) : null}
        </div>
      )}
    </article>
  )
}

export default StatCard
