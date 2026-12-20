import { Loader2 } from 'lucide-react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#F3E6D3] via-[#EAD4B4] to-[#E2C29B]">
        <div className="glass-surface flex flex-col items-center gap-3 rounded-2xl px-8 py-6">
          <Loader2 className="h-7 w-7 animate-spin text-orange-600" />
          <p className="text-sm font-semibold text-stone-800">
            Restoring your session...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
