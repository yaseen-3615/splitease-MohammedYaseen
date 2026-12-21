import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut, RefreshCw, Settings } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { resolveProfileAvatarSrc } from '../utils/avatarPresets';
import { loadProfile, PROFILE_UPDATED_EVENT } from '../utils/profileStorage';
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
  const [avatarSrc, setAvatarSrc] = useState(() => resolveProfileAvatarSrc(loadProfile()));
  const menuRef = useRef(null);

  const isGroupsRoot = pathname === '/groups';

  // Header nav (Settings lives inside the profile dropdown, not here)
  const navItems = [
    {
      label: 'My groups',
      to: '/groups',
      active: isGroupsRoot,
    },
    ...(groupId
      ? [
          {
            label: 'Overview',
            to: `/groups/${groupId}`,
            active: pathname === `/groups/${groupId}`,
          },
          {
            label: 'Expenses',
            to: `/groups/${groupId}/expenses`,
            active: pathname === `/groups/${groupId}/expenses`,
          },
          {
            label: 'Summary & settle',
            to: `/groups/${groupId}/summary`,
            active: pathname === `/groups/${groupId}/summary`,
          },
        ]
      : []),
  ];

  useEffect(() => {
    const syncAvatar = (e) => {
      const profile = e?.detail || loadProfile();
      setAvatarSrc(resolveProfileAvatarSrc(profile));
    };
    window.addEventListener(PROFILE_UPDATED_EVENT, syncAvatar);
    return () => window.removeEventListener(PROFILE_UPDATED_EVENT, syncAvatar);
  }, []);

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
                  <Avatar
                    name={user?.name || 'User'}
                    src={avatarSrc}
                    colorIndex={0}
                    size="sm"
                  />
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
                    aria-label="Profile and settings menu"
                    className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-2rem)] rounded-[16px] border border-[#E8D2B5] bg-white p-2 shadow-lg z-50"
                  >
                    {/* User Identity */}
                    <div className="flex items-center gap-2.5 px-2.5 py-2 border-b border-[#E8D2B5] mb-1.5">
                      <Avatar
                        name={user?.name || 'User'}
                        src={avatarSrc}
                        colorIndex={0}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#663B2B] truncate">
                          {user?.name || 'Signed-in user'}
                        </p>
                        {user?.email && (
                          <a
                            href={`mailto:${user.email}`}
                            className="text-xs text-[#C96F43] hover:underline truncate block"
                          >
                            {user.email}
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Unified Settings Option */}
                    <div className="space-y-0.5 pb-1.5 border-b border-[#E8D2B5] mb-1.5">
                      <Link
                        to="/settings"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-xs font-medium text-[#663B2B] hover:bg-[#FFF4E3] transition-colors"
                      >
                        <Settings className="h-4 w-4 text-[#C96F43] shrink-0" />
                        <span>Settings</span>
                      </Link>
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
