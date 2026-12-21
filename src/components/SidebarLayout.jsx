import { RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Footer } from './Footer';
import { Button } from './ui/Button';

export function SidebarLayout({
  title,
  subtitle,
  onRefresh,
  refreshing = false,
  children,
}) {
  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-[#FFF4E3] text-[#663B2B]">
      <header className="sticky top-0 z-30 border-b border-[#E8D2B5] bg-[#FFF4E3]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Link
              to="/groups"
              className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C96F43] rounded-[8px]"
            >
              <img
                src="/brand/spliteasy-logo-light.svg"
                alt="SplitEasy"
                className="h-8 w-auto"
              />
            </Link>

            <span aria-hidden="true" className="hidden sm:block h-5 w-px bg-[#E8D2B5]" />

            <div className="flex flex-col min-w-0">
              <h1 className="text-base font-bold tracking-tight text-[#663B2B] leading-tight truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-[#663B2B]/75 hidden md:block truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {onRefresh && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onRefresh}
              disabled={refreshing}
              title="Refresh data"
              className="shrink-0"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[#C96F43] ${
                  refreshing ? 'animate-spin' : ''
                }`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {children}
      </main>

      <Footer />
    </div>
  );
}
