import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  FolderKanban,
  Handshake,
  LayoutDashboard,
  LogOut,
  ReceiptText,
  RefreshCw,
  Settings,
  SlidersHorizontal,
  User,
} from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Footer } from './Footer';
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
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const isGroupsRoot = pathname === '/groups';
  const isSettings = pathname === '/settings';

  const navItems = [
    {
      label: 'My groups',
      to: '/groups',
      icon: FolderKanban,
      active: isGroupsRoot,
    },
    ...(groupId
      ? [
          {
            label: 'Overview',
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
            label: 'Summary & settle',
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

  useEffect(() => {
    if (!menuOpen) return undefined;

    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-[#FFF4E3] text-[#663B2B]">
      <header className="sticky top-0 z-30 border-b border-[#E8D2B5] bg-[#FFF4E3]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="h-16 flex items-center justify-between gap-3">
            {/* Left: Clickable Logo + Desktop Nav */}
            <div className="flex items-center gap-6 min-w-0">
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

              <nav
                aria-label="Primary navigation"
                className="hidden md:flex items-center gap-1"
              >
                {navItems.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`px-3 py-1.5 rounded-[8px] text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C96F43] ${
                      item.active
                        ? 'bg-[#663B2B] text-[#FFF4E3]'
                        : 'text-[#663B2B] hover:bg-[#E8D2B5]/60'
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>

            {/* Right: Refresh + Profile Menu */}
            <div className="flex items-center gap-2 shrink-0">
              {onRefresh && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onRefresh}
                  disabled={refreshing}
                  title="Refresh data"
                  aria-label="Refresh data"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 text-[#C96F43] ${
                      refreshing ? 'animate-spin' : ''
                    }`}
                  />
                  <span className="hidden sm:inline">Refresh</span>
                </Button>
              )}

              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  aria-label="Open profile menu"
                  className="inline-flex items-center gap-2 rounded-[8px] border border-[#E8D2B5] bg-white px-2 py-1.5 text-left text-sm font-medium text-[#663B2B] hover:border-[#C96F43] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C96F43] cursor-pointer"
                >
                  <Avatar name={user?.name || 'User'} colorIndex={0} size="sm" />
                  <span className="hidden sm:inline max-w-[130px] truncate text-xs font-semibold">
                    {user?.name || 'Account'}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-[#663B2B]/70 transition-transform ${
                      menuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    aria-label="Profile and account options"
                    className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-[16px] border border-[#E8D2B5] bg-white p-2 shadow-lg z-50"
                  >
                    {/* User Identity */}
                    <div className="px-3 py-2.5 border-b border-[#E8D2B5] mb-1.5">
                      <p className="text-sm font-bold text-[#663B2B] truncate">
                        {user?.name || 'Signed-in user'}
                      </p>
                      {user?.email && (
                        <a
                          href={`mailto:${user.email}`}
                          className="text-xs text-[#C96F43] hover:underline truncate block mt-0.5"
                        >
                          {user.email}
                        </a>
                      )}
                    </div>

                    {/* Settings Options */}
                    <div className="space-y-0.5 pb-1.5 border-b border-[#E8D2B5] mb-1.5">
                      <Link
                        to="/settings"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-xs font-medium text-[#663B2B] hover:bg-[#FFF4E3] transition-colors"
                      >
                        <User className="h-4 w-4 text-[#C96F43] shrink-0" />
                        <span>Account settings</span>
                      </Link>
                      <Link
                        to="/settings#general"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-xs font-medium text-[#663B2B] hover:bg-[#FFF4E3] transition-colors"
                      >
                        <SlidersHorizontal className="h-4 w-4 text-[#C96F43] shrink-0" />
                        <span>General settings</span>
                      </Link>
                    </div>

                    {/* Recommended Navigations */}
                    <div className="space-y-0.5 pb-1.5 border-b border-[#E8D2B5] mb-1.5">
                      <p className="px-3 pt-1 pb-0.5 text-[11px] font-semibold text-[#663B2B]/60">
                        Quick navigation
                      </p>
                      {navItems
                        .filter((item) => item.to !== '/settings')
                        .map((item) => {
                          const Icon = item.icon;
                          return (
                            <Link
                              key={item.to}
                              to={item.to}
                              role="menuitem"
                              onClick={() => setMenuOpen(false)}
                              className="flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-xs font-medium text-[#663B2B] hover:bg-[#FFF4E3] transition-colors"
                            >
                              <Icon className="h-4 w-4 text-[#663B2B]/70 shrink-0" />
                              <span>{item.label}</span>
                            </Link>
                          );
                        })}
                    </div>

                    {/* Sign Out */}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 px-3 py-2 rounded-[8px] text-xs font-semibold text-[#991B1B] hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <LogOut className="h-4 w-4 shrink-0" />
                      <span>Sign out</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Wrapped Navigation Row (no horizontal overflow) */}
          <nav
            aria-label="Mobile navigation"
            className="flex md:hidden flex-wrap items-center gap-1 pb-3 border-t border-[#E8D2B5]/70 pt-2"
          >
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`px-2.5 py-1.5 rounded-[8px] text-xs font-medium transition-colors ${
                  item.active
                    ? 'bg-[#663B2B] text-[#FFF4E3]'
                    : 'text-[#663B2B] hover:bg-[#E8D2B5]/60'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {(title || subtitle) && (
          <div className="mb-6">
            {title && (
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#663B2B]">
                {title}
              </h1>
            )}
            {subtitle && (
              <p className="mt-1 text-sm text-[#663B2B]/75">{subtitle}</p>
            )}
          </div>
        )}
        {children}
      </main>

      <Footer />
    </div>
  );
}
