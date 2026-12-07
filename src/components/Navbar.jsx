import { LayoutDashboard, Plus, Settings, Wallet } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useExpenses } from '../hooks/useExpenses';
import { Button } from './ui/Button';

export function Navbar() {
  const { groups, group, switchGroup, startNewGroup } = useExpenses();
  const { pathname } = useLocation();

  const isDashboard = pathname === '/';
  const isSettings = pathname === '/settings';

  return (
    <header className="glass-nav sticky top-0 z-30">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-4 sm:px-6">
        <div className="flex items-center gap-3 sm:gap-5">
          <Link
            to="/"
            className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-xl"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-sm shadow-orange-600/25">
              <Wallet className="h-4 w-4" />
            </div>
            <div>
              <span className="text-base font-extrabold tracking-tight text-stone-900">
                Split<span className="text-orange-600">Easy</span>
              </span>
              <p className="hidden text-[11px] font-medium text-stone-500 sm:block">
                Daily & Shared Expenses
              </p>
            </div>
          </Link>

          <nav aria-label="Primary navigation" className="flex items-center gap-1">
            <Link
              to="/"
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                isDashboard
                  ? 'bg-orange-100/90 text-orange-700'
                  : 'text-stone-600 hover:bg-[#EFE2CE]/70 hover:text-stone-900'
              }`}
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              <span>Dashboard</span>
            </Link>
            <Link
              to="/settings"
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                isSettings
                  ? 'bg-orange-100/90 text-orange-700'
                  : 'text-stone-600 hover:bg-[#EFE2CE]/70 hover:text-stone-900'
              }`}
            >
              <Settings className="h-3.5 w-3.5" />
              <span>Settings</span>
            </Link>
          </nav>
        </div>

        {isDashboard && groups.length > 0 && group && (
          <div className="hidden items-center gap-1.5 md:flex">
            <select
              aria-label="Switch active group"
              value={group.id}
              onChange={(e) => switchGroup(e.target.value)}
              className="h-8 max-w-[180px] rounded-xl border border-stone-300/80 bg-[#FAF4EA]/90 px-2.5 text-xs font-semibold text-stone-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 cursor-pointer"
            >
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>

            <Button
              variant="secondary"
              size="sm"
              onClick={startNewGroup}
              title="Create another group without deleting existing ones"
            >
              <Plus className="h-3.5 w-3.5 text-blue-600" />
              <span>New Group</span>
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}
