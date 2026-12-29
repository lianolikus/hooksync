import { useEffect, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { t } from './i18n';
import { loadAccount, workspaceKey } from './session';
import { selectStorage } from './source';
import Workspace from './Workspace';

export function AccountGate() {
  const [account, setAccount] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let controller;
    async function check() {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      const timer = setTimeout(() => controller.abort(), 12000);
      try {
        const next = await loadAccount(signal);
        if (signal.aborted) return;
        if (account && workspaceKey(account) !== workspaceKey(next)) {
          // Discard in-memory dialogs and media when another tab changes accounts.
          window.location.reload();
          return;
        }
        if (!account) {
          selectStorage(next);
          setAccount(next);
        }
      } catch {
        if (controller?.signal === signal && !account) setFailed(true);
      } finally {
        clearTimeout(timer);
      }
    }
    if (!account) check();
    const recheck = e => {
      if (e.persisted) window.location.reload();
      else if (document.visibilityState === 'visible' && account) check();
    };
    window.addEventListener('pageshow', recheck);
    document.addEventListener('visibilitychange', recheck);
    return () => {
      window.removeEventListener('pageshow', recheck);
      document.removeEventListener('visibilitychange', recheck);
      controller?.abort();
      controller = null;
    };
  }, [account, attempt]);
  if (account) return <Workspace account={account} />;
  return <main className="account-loading" role="status">
    {!failed ? <LoaderCircle className="spin" aria-label={t('Checking account…')} /> : <>
      <p>{t('Could not verify your account. Your projects are still on this device.')}</p>
      <button className="primary" onClick={() => { setFailed(false); retry(n => n + 1); }}>{t('Try again')}</button>
      <button className="outline" onClick={() => {
        const guest = { signedIn: false };
        selectStorage(guest);
        setAccount(guest);
      }}>{t('Continue as guest')}</button>
    </>}
  </main>;
}

