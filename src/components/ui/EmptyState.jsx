export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="glass-subtle flex flex-col items-center justify-center rounded-2xl border-dashed px-6 py-12 text-center">
      {Icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100/80 text-orange-600">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="text-sm font-semibold text-stone-900">{title}</h3>
      {description && (
        <p className="mt-1 max-w-xs text-sm text-stone-600 leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
