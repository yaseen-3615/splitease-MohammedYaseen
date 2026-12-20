export function Card({ children, className = '' }) {
  return <div className={`glass-surface rounded-2xl ${className}`}>{children}</div>;
}

export function CardHeader({ children, className = '' }) {
  return <div className={`px-5 pt-5 pb-3.5 sm:px-6 sm:pt-6 ${className}`}>{children}</div>;
}

export function CardTitle({ children, className = '' }) {
  return (
    <h2 className={`text-lg font-bold tracking-tight text-stone-900 ${className}`}>
      {children}
    </h2>
  );
}

export function CardDescription({ children, className = '' }) {
  return <p className={`text-sm text-stone-600 mt-1 ${className}`}>{children}</p>;
}

export function CardContent({ children, className = '' }) {
  return <div className={`px-5 pb-5 sm:px-6 sm:pb-6 ${className}`}>{children}</div>;
}
