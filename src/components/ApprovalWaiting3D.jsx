import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, RefreshCw, XCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { fetchJoinRequestStatus } from '../services/groupService';
import { Button } from './ui/Button';

export function ApprovalWaiting3D({
  requestId,
  initialGroupName = 'your group',
  onApproved,
  onReset,
}) {
  const navigate = useNavigate();
  const [status, setStatus] = useState('pending');
  const [groupName, setGroupName] = useState(initialGroupName);
  const [approvedGroupId, setApprovedGroupId] = useState(null);
  const [checking, setChecking] = useState(false);
  const [pollError, setPollError] = useState('');

  const checkStatus = async () => {
    if (!requestId) return;
    setChecking(true);
    setPollError('');
    try {
      const res = await fetchJoinRequestStatus(requestId);
      const req = res.request;
      setStatus(req.status);
      if (req.groupName) setGroupName(req.groupName);
      if (req.status === 'approved' && req.groupId) {
        setApprovedGroupId(req.groupId);
        onApproved?.(req.groupId);
      }
    } catch (err) {
      setPollError(err.message || 'Could not check request status.');
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (!requestId || status !== 'pending') return undefined;
    const interval = setInterval(() => {
      checkStatus();
    }, 5000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestId, status]);

  return (
    <div
      className="frost-panel rounded-[16px] p-6 sm:p-8 text-center space-y-5 animate-fade-slide-up"
      role="status"
      aria-live="polite"
    >
      {/* Lightweight CSS 3D Floating Group Emblem (respects prefers-reduced-motion) */}
      <div className="mx-auto flex h-32 w-32 items-center justify-center scene-3d" aria-hidden="true">
        {status === 'approved' ? (
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-100 border border-green-300 text-green-700">
            <CheckCircle2 className="h-10 w-10" />
          </div>
        ) : status === 'rejected' ? (
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-red-100 border border-red-300 text-red-700">
            <XCircle className="h-10 w-10" />
          </div>
        ) : (
          <div className="relative h-24 w-24 flex items-center justify-center">
            <div className="prism-3d relative h-16 w-16">
              <div className="absolute inset-0 rounded-[14px] border border-[#E8D2B5] bg-[#FFF4E3]/80 backdrop-blur-md shadow-md flex items-center justify-center">
                <img
                  src="/brand/spliteasy-icon.svg"
                  alt=""
                  className="h-9 w-9"
                />
              </div>
              <div
                className="absolute inset-0 rounded-[14px] border border-[#C96F43]/50 bg-[#C96F43]/10"
                style={{ transform: 'translateZ(-14px)' }}
              />
            </div>
            {/* Connected orbiting member indicator dots */}
            <span className="node-pulse absolute top-1 left-4 h-3 w-3 rounded-full bg-[#663B2B]" />
            <span className="node-pulse absolute bottom-2 right-3 h-3 w-3 rounded-full bg-[#C96F43]" />
            <span className="node-pulse absolute top-5 right-1 h-2.5 w-2.5 rounded-full bg-[#D9A044]" />
          </div>
        )}
      </div>

      {status === 'pending' && (
        <div className="space-y-2 max-w-md mx-auto">
          <p className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E8D2B5] bg-[#FFF4E3] px-2.5 py-1 text-xs font-semibold text-[#663B2B]">
            <Clock className="h-3.5 w-3.5 text-[#C96F43]" />
            <span>Status: Pending</span>
          </p>
          <h2 className="text-xl font-bold text-[#663B2B]">
            Waiting for Owner approval
          </h2>
          <p className="text-sm text-[#663B2B]/80">
            Your request to join <strong>{groupName}</strong> has been received. You will gain access as soon as the Group Owner approves it.
          </p>
          {pollError && (
            <p role="alert" className="text-xs font-medium text-[#991B1B]">
              {pollError}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={checkStatus}
              disabled={checking}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[#C96F43] ${checking ? 'animate-spin' : ''}`}
              />
              <span>{checking ? 'Checking...' : 'Check status'}</span>
            </Button>
            <Link to="/groups">
              <Button variant="ghost" size="sm">
                Back to my groups
              </Button>
            </Link>
          </div>
        </div>
      )}

      {status === 'approved' && (
        <div className="space-y-2 max-w-md mx-auto">
          <h2 className="text-xl font-bold text-green-800">
            Request approved
          </h2>
          <p className="text-sm text-[#663B2B]/80">
            You are now an active member of <strong>{groupName}</strong>.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            {approvedGroupId ? (
              <Button
                variant="primary"
                size="md"
                onClick={() => navigate(`/groups/${approvedGroupId}`, { replace: true })}
              >
                <span>Open group workspace</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Link to="/groups">
                <Button variant="primary" size="md">
                  Go to my groups
                </Button>
              </Link>
            )}
          </div>
        </div>
      )}

      {status === 'rejected' && (
        <div className="space-y-2 max-w-md mx-auto">
          <h2 className="text-xl font-bold text-[#991B1B]">
            Request declined
          </h2>
          <p className="text-sm text-[#663B2B]/80">
            The Owner of <strong>{groupName}</strong> did not approve your join request.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            {onReset && (
              <Button variant="secondary" size="sm" onClick={onReset}>
                Try another invitation
              </Button>
            )}
            <Link to="/groups">
              <Button variant="primary" size="sm">
                Back to my groups
              </Button>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
