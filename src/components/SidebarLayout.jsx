import { useState } from 'react';
import {
  FolderKanban,
  Handshake,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptText,
  RefreshCw,
  Settings,
  Wallet,
  X,
} from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Avatar } from './ui/Avatar';
import { Button } from './ui/Button';

export function SidebarLayout({
  title,
  subtitle,
  onRefresh,
  refreshing = false,
  children,
}) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const { groupId } = useParams();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isGroupsRoot = pathname === '/groups';
  const isSettings = pathname === '/settings';

  const navItems = [
    {
      label: 'My Groups',
      to: '/groups',
      icon: FolderKanban,
      active: isGroupsRoot,
    },
    ...(groupId
      ? [
          {
            label: 'Group Overview',
            to: `/groups/${groupId}`,
            icon: LayoutDashboard,
            active: pathname === `/groups/${groupId}`,
          },
          {
            label: 'Expenses',
            to: `/groups/${groupId}/expenses`,
            icon: ReceiptText,
            active: pathname === `/groups/${groupId}/expenses`,
          },
          {
            label: 'Summary & Settle',
            to: `/groups/${groupId}/summary`,
            icon: Handshake,
            active: pathname === `/groups/${groupId}/summary`,
          },
        ]
      : []),
    {
      label: 'Settings',
      to: '/settings',
      icon: Settings,
      active: isSettings,
    },
  ];

  const renderNavLinks = (onNavigate) => (
    <nav aria-label="Sidebar Navigation" className="flex flex-col gap-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              item.active
                ? 'bg-orange-100/90 text-orange-700 font-bold shadow-2xs'
                : 'text-stone-700 font-medium hover:bg-white/75 hover:text-stone-900'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  const renderSidebarFooter = () => (
    <div className="pt-4 border-t border-stone-300/60 space-y-2">
      <Link
        to="/settings"
        onClick={() => setMobileMenuOpen(false)}
        className="glass-subtle flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-white/80 transition-colors"
      >
        <Avatar name={user?.name || 'User'} colorIndex={0} size="md" />
        <div className="flex flex-col min-w-0">
          <span className="text-sm font-semibold text-stone-900 truncate">
            {user?.name || 'Account'}
          </span>
          <span className="text-xs text-stone-600 truncate">
            {user?.email || ''}
          </span>
        </div>
      </Link>

      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          setMobileMenuOpen(false);
          logout();
        }}
        className="w-full justify-start text-red-700 hover:bg-red-50/80 hover:text-red-800"
      >
        <LogOut className="h-4 w-4" />
        <span>Logout</span>
      </Button>
    </div>
  );

  return (
    <div className="relative min-h-screen overflow-x-clip bg-gradient-to-br from-[#F3E6D3] via-[#EAD4B4] to-[#E2C29B] text-stone-900">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-24 -left-20 h-96 w-96 rounded-full bg-orange-500/35 blur-3xl" />
        <div className="absolute top-1/4 -right-24 h-[28rem] w-[28rem] rounded-full bg-amber-400/45 blur-3xl" />
        <div className="absolute -bottom-24 left-1/4 h-96 w-96 rounded-full bg-rose-400/30 blur-3xl" />
        <div className="absolute bottom-10 right-1/4 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
      </div>

      {/* Persistent Left Sidebar (Desktop) */}
      <aside className="glass-nav hidden lg:flex fixed left-0 top-0 h-screen w-60 border-r z-40 flex-col justify-between p-4">
        <div className="flex flex-col gap-6">
          <Link to="/groups" className="flex items-center gap-3 px-2 pt-1">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-white shadow-sm shadow-orange-600/25 shrink-0">
              <Wallet className="h-4 w-4" />
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-extrabold tracking-tight text-stone-900 leading-tight">
                Split<span className="text-orange-600">Easy</span>
              </span>
              <span className="text-[11px] font-medium text-stone-500">
                Group Expenses
              </span>
            </div>
          </Link>

          {renderNavLinks()}
        </div>

        {renderSidebarFooter()}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-stone-900/35 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="glass-surface fixed left-0 top-0 h-screen w-64 border-r border-white/60 flex flex-col justify-between p-4 z-10">
            <div className="flex flex-col gap-6">
              <div className="flex items-center justify-between px-2 pt-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-white">
                    <Wallet className="h-4 w-4" />
                  </div>
                  <span className="text-lg font-extrabold text-stone-900">
                    Split<span className="text-orange-600">Easy</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 rounded-lg text-stone-600 hover:bg-white/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {renderNavLinks(() => setMobileMenuOpen(false))}
            </div>

            {renderSidebarFooter()}
          </aside>
        </div>
      )}

      {/* Main Workspace Wrapper */}
      <div className="relative z-10 lg:pl-60 flex flex-col min-h-screen">
        <header className="glass-nav sticky top-0 z-30 border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 -ml-2 rounded-xl text-stone-700 hover:bg-white/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="flex flex-col min-w-0">
                <h1 className="text-lg font-extrabold tracking-tight text-stone-900 leading-tight truncate">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs text-stone-600 hidden sm:block truncate">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {onRefresh && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onRefresh}
                  disabled={refreshing}
                  title="Refresh data"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 text-blue-600 ${
                      refreshing ? 'animate-spin' : ''
                    }`}
                  />
                  <span className="hidden sm:inline">Refresh</span>
                </Button>
              )}
              <Link
                to="/settings"
                className="glass-subtle hidden sm:inline-flex items-center gap-2 py-1 pl-1 pr-3 rounded-full hover:bg-white/80 transition-colors"
              >
                <Avatar name={user?.name || 'User'} colorIndex={0} size="sm" />
                <span className="max-w-[120px] truncate text-xs font-semibold text-stone-800">
                  {user?.name || 'Settings'}
                </span>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={logout}
                aria-label="Logout"
                title="Logout"
                className="sm:hidden"
              >
                <LogOut className="h-4 w-4 text-red-700" />
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
