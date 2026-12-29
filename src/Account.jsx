import { useState } from 'react';
import { CircleUserRound, LogOut, LogIn, LoaderCircle } from 'lucide-react';
import { t } from './i18n';
import { signIn, signOut } from './session';

function PasswordForm({ onGuest }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault();
    if (!password || busy) return;
    setBusy(true); setError('');
    try {
      await signIn(password);
      window.location.reload();
    } catch (err) {
      setError(err.message || 'Could not sign in. Please try again.');
      setBusy(false);
    }
  }
  return (
    <form className="account-panel" onSubmit={submit}>
      <h3><CircleUserRound />{t('Sign in to HookYarn')}</h3>
      <p>{t('Enter the app password to unlock the AI tools. Your projects stay in this browser.')}</p>
      <label>
        {t('Password')}
        <input type="password" autoComplete="current-password" autoFocus value={password}
          onChange={(e) => setPassword(e.target.value)} maxLength={200} />
      </label>
      <button className="primary" type="submit" disabled={busy || !password}>
        {busy ? <LoaderCircle className="spin" /> : <LogIn />}
        {t(busy ? 'Signing in…' : 'Sign in')}
      </button>
      {error && <div className="warning" role="alert">{t(error)}</div>}
      {onGuest && <button className="link" type="button" onClick={onGuest}>{t('Continue as guest')}</button>}
      <small>{t('You can use the counter and save projects here as a guest. AI tools require sign-in.')}</small>
    </form>
  );
}

export function AccountPanel({ account, onGuest, copyGuest }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  if (!account.signedIn) return <PasswordForm onGuest={onGuest} />;
  return (
    <section className="account-panel">
      <div className="between">
        <h3><CircleUserRound />{account.name || t('My account')}</h3>
        <button className="link logout" type="button" disabled={busy} onClick={async () => {
          setBusy(true); setError(false);
          try { await signOut(); window.location.reload(); }
          catch { setError(true); setBusy(false); }
        }}>
          {busy ? <LoaderCircle className="spin" /> : <LogOut />}{t('Sign out')}
        </button>
      </div>
      {account.email && <p>{account.email}</p>}
      <small>{t('Your projects are saved separately for this account in this browser. They do not sync across devices.')}</small>
      {error && <small role="alert">{t('Could not sign out. Please try again.')}</small>}
      {copyGuest && <>
        <small>{t('Projects saved before sign-in stay in the guest workspace. Copy them to use them here.')}</small>
        <button className="outline" disabled={busy} onClick={async () => {
          setBusy(true); setError(false);
          try { await copyGuest(); } catch { setError(true); } finally { setBusy(false); }
        }}>{busy && <LoaderCircle className="spin" />}{t('Copy guest projects')}</button>
        {error && <small role="alert">{t('Could not copy projects. The originals are still in guest mode.')}</small>}
      </>}
    </section>
  );
}
