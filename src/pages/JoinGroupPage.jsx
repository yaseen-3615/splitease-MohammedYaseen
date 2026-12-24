import { useEffect, useState } from 'react';
import { AlertCircle, KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ApprovalWaiting3D } from '../components/ApprovalWaiting3D';
import { Footer } from '../components/Footer';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAuth } from '../hooks/useAuth';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useExpenses } from '../hooks/useExpenses';
import { joinGroupByInvite, resolveInviteLink } from '../services/groupService';

export function JoinGroupPage() {
  const { token } = useParams();
  const location = useLocation();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { loadGroups } = useExpenses();

  useDocumentMeta(
    'Join group',
    'Accept a SplitEasy group invitation securely with Owner approval.'
  );

  const [resolving, setResolving] = useState(true);
  const [inviteInfo, setInviteInfo] = useState(null);
  const [resolveError, setResolveError] = useState('');

  const [secretAccessKey, setSecretAccessKey] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setResolving(true);
    setResolveError('');

    resolveInviteLink(token)
      .then((res) => {
        if (!cancelled) setInviteInfo(res.invitation);
      })
      .catch((err) => {
        if (!cancelled) {
          setResolveError(err.message || 'This invitation link is invalid or expired.');
        }
      })
      .finally(() => {
        if (!cancelled) setResolving(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError('');

    if (inviteInfo?.secretKeyRequired && !secretAccessKey.trim()) {
      setSubmitError('Please enter the group secret access key.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await joinGroupByInvite({
        inviteToken: token,
        ...(secretAccessKey ? { secretAccessKey } : {}),
      });
      setSecretAccessKey('');
      setSubmittedRequest(res.request);
    } catch (err) {
      setSubmitError(err.message || 'Could not submit your join request.');
    } finally {
      setSubmitting(false);
    }
  };

  const formattedExpiry = inviteInfo?.expiresAt
    ? new Date(inviteInfo.expiresAt).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : '';

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-[#FFF4E3] text-[#663B2B]">
      <header className="border-b border-[#E8D2B5] bg-[#FFF4E3]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to={isAuthenticated ? '/groups' : '/login'} className="shrink-0">
            <img
              src="/brand/spliteasy-logo-light.svg"
              alt="SplitEasy"
              className="h-8 w-auto"
            />
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-lg w-full mx-auto px-4 sm:px-6 py-10 flex flex-col justify-center">
        {resolving || authLoading ? (
          <Card className="p-8 text-center">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="h-6 w-6 animate-spin text-[#C96F43]" />
              <p className="text-sm font-medium text-[#663B2B]">
                Validating invitation link...
              </p>
            </div>
          </Card>
        ) : resolveError ? (
          <Card className="p-6 space-y-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-[#991B1B] shrink-0 mt-0.5" />
              <div>
                <h1 className="text-lg font-bold text-[#663B2B]">Invitation unavailable</h1>
                <p className="text-sm text-[#663B2B]/80 mt-1">{resolveError}</p>
              </div>
            </div>
            <Link to={isAuthenticated ? '/groups' : '/login'}>
              <Button variant="primary" size="md">
                {isAuthenticated ? 'Back to my groups' : 'Go to sign in'}
              </Button>
            </Link>
          </Card>
        ) : submittedRequest ? (
          <ApprovalWaiting3D
            requestId={submittedRequest.id}
            initialGroupName={submittedRequest.groupName || inviteInfo?.groupName}
            onApproved={() => loadGroups()}
            onReset={() => setSubmittedRequest(null)}
          />
        ) : !isAuthenticated ? (
          <Card className="p-6 space-y-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-[#C96F43] shrink-0 mt-0.5" />
              <div>
                <h1 className="text-lg font-bold text-[#663B2B]">
                  Join {inviteInfo?.groupName || 'SplitEasy group'}
                </h1>
                <p className="text-sm text-[#663B2B]/80 mt-1">
                  Sign in or create an account to continue. After signing in, this invitation will be revalidated automatically.
                </p>
                {formattedExpiry && (
                  <p className="text-xs text-[#663B2B]/65 mt-2">
                    Link valid until {formattedExpiry} (your local time).
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2.5 pt-2">
              <Link
                to="/login"
                state={{ from: { pathname: location.pathname } }}
              >
                <Button variant="primary" size="md">
                  Sign in to continue
                </Button>
              </Link>
              <Link
                to="/register"
                state={{ from: { pathname: location.pathname } }}
              >
                <Button variant="secondary" size="md">
                  Create account
                </Button>
              </Link>
            </div>
          </Card>
        ) : (
          <Card>
            <CardHeader className="border-b border-[#E8D2B5]">
              <CardTitle>Request to join {inviteInfo?.groupName}</CardTitle>
              <CardDescription>
                An invitation link does not grant access immediately. The Group Owner must approve your request.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-5">
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {formattedExpiry && (
                  <p className="text-xs text-[#663B2B]/70 rounded-[8px] border border-[#E8D2B5] bg-[#FFF8EC] px-3 py-2">
                    Expires: <strong>{formattedExpiry}</strong> (local time)
                  </p>
                )}

                {inviteInfo?.secretKeyRequired && (
                  <div className="relative">
                    <Input
                      label="Group secret access key"
                      type="password"
                      autoComplete="off"
                      value={secretAccessKey}
                      onChange={(e) => {
                        setSecretAccessKey(e.target.value);
                        if (submitError) setSubmitError('');
                      }}
                      helperText="Enter the separate secret access key shared by the Group Owner."
                      inputClassName="pl-10"
                    />
                    <KeyRound
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 text-[#C96F43]"
                    />
                  </div>
                )}

                {submitError && (
                  <div
                    role="alert"
                    className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                  >
                    {submitError}
                  </div>
                )}

                <Button type="submit" size="lg" disabled={submitting} className="w-full">
                  {submitting ? 'Submitting request...' : 'Request to join group'}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </main>

      <Footer compact />
    </div>
  );
}
