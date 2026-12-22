import React, { useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { Translations } from '../lib/i18n';

interface PWAInstallButtonProps {
  t: Translations;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ t, compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (compact) return null;
    return (
      <p className="text-sm font-medium text-[#00A884]">{t.progress.installInstalled}</p>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#E6006B] text-white text-sm font-semibold hover:bg-[#B80055] active:scale-[0.98] transition whitespace-nowrap shrink-0"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{t.progress.installBtn}</span>
      </button>
    );
  }

  if (isIOS || !compact) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FFE8F1] text-[#B80055] text-sm font-semibold hover:bg-[#FFD6E6] active:scale-[0.98] transition whitespace-nowrap shrink-0"
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>{t.progress.installIosBtn}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
            role="dialog"
            aria-modal="true"
            aria-label={t.progress.installIosTitle}
          >
            <div className="w-full max-w-sm rounded-3xl bg-white border border-[#F3C6DA] p-6 space-y-4">
              <h3 className="font-display text-lg font-bold text-[#1F0F17]">
                {t.progress.installIosTitle}
              </h3>
              <ol className="text-sm text-[#644052] space-y-2 list-decimal list-inside leading-relaxed">
                <li>{t.progress.installIosStep1}</li>
                <li>{t.progress.installIosStep2}</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] rounded-xl bg-[#E6006B] text-white text-sm font-semibold hover:bg-[#B80055] transition-colors"
              >
                {t.progress.closeBtn}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
