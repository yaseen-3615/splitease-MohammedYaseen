import { Link } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { Button } from '../components/ui/Button';
import { useAuth } from '../hooks/useAuth';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export function NotFoundPage() {
  const { isAuthenticated } = useAuth();

  useDocumentMeta(
    'Page not found',
    'The requested SplitEasy page could not be found. Return to your expense groups or sign in.'
  );

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-[#FFF4E3] text-[#663B2B]">
      <header className="border-b border-[#E8D2B5] bg-[#FFF4E3]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center">
          <Link
            to={isAuthenticated ? '/groups' : '/login'}
            className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C96F43] rounded-[8px]"
          >
            <img
              src="/brand/spliteasy-logo-light.svg"
              alt="SplitEasy"
              className="h-8 w-auto"
            />
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-16 flex flex-col justify-center">
        <div className="bg-white border border-[#E8D2B5] rounded-[16px] p-6 sm:p-8 space-y-4">
          <p className="text-sm font-semibold text-[#C96F43]">Error 404</p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#663B2B]">
            This page does not exist
          </h1>
          <p className="text-sm text-[#663B2B]/80 leading-relaxed">
            The link may be mistyped or the page may have moved. Use the button below to return to SplitEasy.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link to={isAuthenticated ? '/groups' : '/login'}>
              <Button variant="primary" size="md">
                {isAuthenticated ? 'Go to my groups' : 'Go to sign in'}
              </Button>
            </Link>
            {isAuthenticated && (
              <Link to="/settings">
                <Button variant="secondary" size="md">
                  Account settings
                </Button>
              </Link>
            )}
          </div>
        </div>
      </main>

      <Footer compact />
    </div>
  );
}
