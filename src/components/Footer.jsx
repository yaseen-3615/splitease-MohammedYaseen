import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const CURRENT_YEAR = new Date().getFullYear();

export function Footer({ compact = false }) {
  const { isAuthenticated, logout } = useAuth();
  const { groupId } = useParams();

  return (
    <footer className="mt-auto border-t border-[#E8D2B5] bg-[#FFF4E3]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {!compact && (
          <div className="grid grid-cols-1 gap-8 pb-8 border-b border-[#E8D2B5] sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3">
              <Link to={isAuthenticated ? '/groups' : '/login'} className="inline-block">
                <img
                  src="/brand/spliteasy-logo-light.svg"
                  alt="SplitEasy"
                  className="h-7 w-auto"
                />
              </Link>
              <p className="text-xs leading-relaxed text-[#663B2B]/80 max-w-xs">
                Shared expense ledger for roommates, trips, and everyday groups. Tracks bills in exact paise so balances add up to zero.
              </p>
            </div>

            <div>
              <h2 className="text-xs font-bold text-[#663B2B] mb-3">
                Navigation
              </h2>
              <ul className="space-y-2 text-xs text-[#663B2B]/80">
                {isAuthenticated ? (
                  <>
                    <li>
                      <Link
                        to="/groups"
                        className="hover:text-[#C96F43] transition-colors font-medium"
                      >
                        My Groups
                      </Link>
                    </li>
                    {groupId && (
                      <>
                        <li>
                          <Link
                            to={`/groups/${groupId}`}
                            className="hover:text-[#C96F43] transition-colors font-medium"
                          >
                            Group Overview
                          </Link>
                        </li>
                        <li>
                          <Link
                            to={`/groups/${groupId}/expenses`}
                            className="hover:text-[#C96F43] transition-colors font-medium"
                          >
                            Expenses
                          </Link>
                        </li>
                        <li>
                          <Link
                            to={`/groups/${groupId}/summary`}
                            className="hover:text-[#C96F43] transition-colors font-medium"
                          >
                            Summary &amp; Settlements
                          </Link>
                        </li>
                      </>
                    )}
                    <li>
                      <Link
                        to="/settings"
                        className="hover:text-[#C96F43] transition-colors font-medium"
                      >
                        Account Settings
                      </Link>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <Link
                        to="/login"
                        className="hover:text-[#C96F43] transition-colors font-medium"
                      >
                        Sign in
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/register"
                        className="hover:text-[#C96F43] transition-colors font-medium"
                      >
                        Create account
                      </Link>
                    </li>
                  </>
                )}
              </ul>
            </div>

            <div>
              <h2 className="text-xs font-bold text-[#663B2B] mb-3">
                What it does
              </h2>
              <ul className="space-y-2 text-xs text-[#663B2B]/80">
                <li>Private groups with invite codes</li>
                <li>Exact integer-paise arithmetic</li>
                <li>Minimum-transfer settlement list</li>
                <li>Email and Google sign-in</li>
              </ul>
            </div>

            <div>
              <h2 className="text-xs font-bold text-[#663B2B] mb-3">
                Account &amp; security
              </h2>
              <ul className="space-y-2 text-xs text-[#663B2B]/80">
                {isAuthenticated && (
                  <li>
                    <button
                      type="button"
                      onClick={logout}
                      className="hover:text-[#C96F43] transition-colors font-medium cursor-pointer"
                    >
                      Sign out
                    </button>
                  </li>
                )}
                <li>Tokens stored in session storage</li>
                <li>Historical balances stay intact</li>
                <li>Per-group access isolation</li>
              </ul>
            </div>
          </div>
        )}

        <div
          className={`flex flex-col items-start justify-between gap-3 text-xs text-[#663B2B]/75 sm:flex-row sm:items-center ${
            compact ? '' : 'pt-6'
          }`}
        >
          <p>&copy; {CURRENT_YEAR} SplitEasy. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              to={isAuthenticated ? '/groups' : '/login'}
              className="hover:text-[#C96F43] transition-colors"
            >
              Home
            </Link>
            {isAuthenticated && (
              <Link
                to="/settings"
                className="hover:text-[#C96F43] transition-colors"
              >
                Settings
              </Link>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
