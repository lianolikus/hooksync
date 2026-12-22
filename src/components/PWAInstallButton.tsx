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
      <p className="font-mono text-xs font-bold uppercase tracking-[0.06em] text-[#00F5A0]">
        {t.progress.installInstalled}
      </p>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2.5 rounded-[4px] bg-[#FF2E93] text-white font-mono text-xs font-bold uppercase tracking-[0.05em] hover:bg-[#E01F7D] active:scale-[0.98] transition whitespace-nowrap shrink-0"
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
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2.5 rounded-[4px] bg-[#FF2E93]/15 border border-[#FF2E93] text-white font-mono text-xs font-bold uppercase tracking-[0.05em] hover:bg-[#FF2E93]/25 active:scale-[0.98] transition whitespace-nowrap shrink-0"
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>{t.progress.installIosBtn}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label={t.progress.installIosTitle}
          >
            <div className="w-full max-w-sm rounded-[10px] bg-[#16151E] border border-white/[0.12] p-6 space-y-4">
              <h3 className="font-display text-lg font-bold text-white">
                {t.progress.installIosTitle}
              </h3>
              <ol className="text-sm text-[#F5F3F7]/75 space-y-2 list-decimal list-inside leading-relaxed">
                <li>{t.progress.installIosStep1}</li>
                <li>{t.progress.installIosStep2}</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[42px] rounded-[4px] bg-[#FF2E93] text-white font-mono text-xs font-bold uppercase tracking-[0.06em] hover:bg-[#E01F7D] transition-colors"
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
