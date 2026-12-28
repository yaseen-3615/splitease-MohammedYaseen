import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, Info, QrCode, X } from 'lucide-react';
import { Avatar } from './ui/Avatar';
import { Button } from './ui/Button';

function formatExactINR(paise = 0) {
  const safePaise = Number.isFinite(Number(paise)) ? Number(paise) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safePaise / 100);
}

export function PaySettlementModal({
  settlement,
  paymentInfo,
  recipientColorIndex = 0,
  onClose,
}) {
  const [copiedUpi, setCopiedUpi] = useState(false);

  useEffect(() => {
    if (!settlement) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [settlement, onClose]);

  if (!settlement) return null;

  const recipientName = settlement.to?.name || 'Member';
  const amountPaise = Number(settlement.amountPaise) || 0;
  const amountRupees = (amountPaise / 100).toFixed(2);
  const upiId = paymentInfo?.upiId || '';
  const upiQrDataUrl = paymentInfo?.upiQrDataUrl || '';

  const upiDeepLink = upiId
    ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
        recipientName
      )}&am=${encodeURIComponent(amountRupees)}&cu=INR`
    : '';

  const handleCopyUpi = async () => {
    if (!upiId) return;
    try {
      await navigator.clipboard.writeText(upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pay-settlement-title"
    >
      <div
        className="fixed inset-0 bg-stone-900/35 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="frost-modal relative z-10 w-full max-w-md max-h-[90vh] overflow-y-auto rounded-[16px] p-6 space-y-5 animate-fade-slide-up">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close payment modal"
          className="absolute right-4 top-4 rounded-[8px] p-1 text-[#663B2B]/60 hover:bg-[#FFF4E3]/70 hover:text-[#663B2B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C96F43] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 pr-6">
          <Avatar name={recipientName} colorIndex={recipientColorIndex} size="md" />
          <div className="min-w-0">
            <h3
              id="pay-settlement-title"
              className="text-base font-bold text-[#663B2B] truncate"
            >
              Pay {recipientName}
            </h3>
            <p className="text-xs text-[#663B2B]/75">
              Recommended settlement from {settlement.from?.name || 'you'}
            </p>
          </div>
        </div>

        {/* Exact Amount */}
        <div className="frost-subtle rounded-[12px] px-4 py-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-[#663B2B]/80">Amount to pay</span>
          <span className="text-lg font-extrabold tabular-nums text-[#C96F43]">
            {formatExactINR(amountPaise)}
          </span>
        </div>

        {/* QR Code Display */}
        {upiQrDataUrl ? (
          <div className="flex flex-col items-center gap-2.5">
            <div className="rounded-[16px] border border-[#E8D2B5] bg-white p-3 shadow-sm">
              <img
                src={upiQrDataUrl}
                alt={`${recipientName}'s UPI QR code`}
                className="h-56 w-56 max-w-full rounded-[10px] object-contain"
              />
            </div>
            <p className="text-xs text-[#663B2B]/75 text-center">
              Scan this QR code with any UPI app (GPay, PhonePe, Paytm, BHIM)
            </p>
          </div>
        ) : (
          <div className="frost-subtle flex flex-col items-center justify-center rounded-[12px] border-dashed px-5 py-8 text-center">
            <QrCode className="mb-2 h-8 w-8 text-[#C96F43]/70" />
            <p className="text-sm font-bold text-[#663B2B]">
              No QR code uploaded yet
            </p>
            <p className="mt-1 max-w-xs text-xs text-[#663B2B]/75">
              {upiId
                ? `${recipientName} hasn't uploaded a QR image, but you can pay using their UPI ID below.`
                : `Ask ${recipientName} to add their UPI ID and QR code in Settings so you can pay directly here.`}
            </p>
          </div>
        )}

        {/* UPI ID & Direct Link */}
        {upiId && (
          <div className="space-y-2.5">
            <div className="frost-subtle flex items-center justify-between gap-2 rounded-[10px] px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#663B2B]/65">UPI ID</p>
                <p className="truncate font-mono text-sm font-bold text-[#663B2B]">
                  {upiId}
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={handleCopyUpi}>
                {copiedUpi ? (
                  <Check className="h-3.5 w-3.5 text-green-700" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-[#C96F43]" />
                )}
                <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
              </Button>
            </div>

            <a
              href={upiDeepLink}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[8px] border border-[#663B2B] bg-[#663B2B] px-4 text-sm font-semibold text-[#FFF4E3] shadow-sm transition-all hover:bg-[#522E21] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C96F43]"
            >
              <ExternalLink className="h-4 w-4" />
              <span>Open in UPI App</span>
            </a>
          </div>
        )}

        <p className="flex items-start gap-2 rounded-[10px] border border-[#E8D2B5]/80 bg-[#FFF8EC]/60 px-3 py-2 text-[11px] text-[#663B2B]/80">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C96F43]" />
          <span>
            SplitEasy only displays {recipientName}&apos;s payment details. It does not initiate bank transfers or automatically mark this settlement as paid.
          </span>
        </p>

        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
