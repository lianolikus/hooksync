import { useEffect, useState } from 'react';
import { Check, LockKeyhole, RefreshCw } from 'lucide-react';
import { t } from './i18n';
import { requestSignIn } from './session';

const failed = 'Could not load the Entrim settings. Please try again.';

export function SignInLink({ settings = false }) {
  return (
    <button type="button" className="entrim-signin link" onClick={() => requestSignIn(settings ? 'entrim' : '')}>
      {t('Sign in with password')}
    </button>
  );
}

export function Entrim() {
  const [info, setInfo] = useState(null);
  const [busy, setBusy] = useState(true);
  const [verified, setVerified] = useState(false);
  const [issue, setIssue] = useState('');

  async function connect(test = false, signal) {
    setBusy(true);
    setIssue('');
    setVerified(false);
    try {
      const response = await fetch('/api/entrim', {
        method: test ? 'POST' : 'GET', signal, cache: 'no-store', redirect: 'error',
        ...(test && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ test: true }) }),
      });
      const result = await response.json();
      if (signal?.aborted) return;
      if (!response.ok || result.issue || typeof result.configured !== 'boolean') {
        if (response.status === 401) setInfo(old => old && { ...old, signedIn: false });
        else setIssue(result.issue || failed);
        return;
      }
      setInfo(result);
      setVerified(test && result.configured);
    } catch {
      if (!signal?.aborted) setIssue(failed);
    } finally {
      if (!signal?.aborted) setBusy(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    connect(false, controller.signal);
    return () => controller.abort();
  }, []);

  return (
    <section className="entrim" aria-label={t('Entrim connection')}>
      <div className="between">
        <h3><LockKeyhole /> Entrim</h3>
        {info?.configured && <span className="connected"><Check />{t('Configured')}</span>}
      </div>
      {info?.model && <span className="model">{info.model}</span>}
      {info && !info.configured && <small>{t('Entrim is not configured on the server.')}</small>}
      {info?.configured && (!info.signedIn ? (
        <>
          <small>{t('Sign in to use the AI assistant. No personal API key is needed.')}</small>
          <SignInLink settings />
        </>
      ) : (
        <>
          <small>{t('HookYarn uses the server key. Testing sends “Hello” to Entrim and may use credits.')}</small>
          <button type="button" className="outline" disabled={busy} onClick={() => connect(true)}>
            <RefreshCw className={busy ? 'spin' : ''}/>{t(busy ? 'Testing connection…' : 'Test connection')}
          </button>
        </>
      ))}
      <div aria-live="polite" className="key-status">
        {busy && !info && <small>{t('Checking settings…')}</small>}
        {verified && <small>{t('Connection verified.')}</small>}
        {issue && <div className="warning" role="alert">{t(issue)}</div>}
        {!busy && !info && <button type="button" className="link" onClick={() => connect()}>{t('Try again')}</button>}
      </div>
    </section>
  );
}
