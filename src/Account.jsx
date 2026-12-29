import { useEffect, useState } from 'react';
import { CircleUserRound, LogOut, LogIn, LoaderCircle, UserPlus } from 'lucide-react';
import { t } from './i18n';
import { signIn, signInAccount, signUpAccount, signOut } from './session';

// Signing in uses the email account. The legacy shared app password stays
// available as a third tab so existing deployments and the owner login work.
function AuthForm({ onGuest }) {
  const [mode, setMode] = useState('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [invite, setInvite] = useState('');
  const [needsInvite, setNeedsInvite] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    fetch('/api/auth', { cache: 'no-store' })
      .then(r => r.json())
      .then(info => { if (alive) setNeedsInvite(!!info?.configured); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  function switchMode(next) {
    setMode(next); setError(''); setPassword('');
  }

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    if (mode === 'legacy') {
      if (!password) return;
      setBusy(true); setError('');
      try { await signIn(password); window.location.reload(); }
      catch (err) { setError(err.message || 'Could not sign in. Please try again.'); setBusy(false); }
      return;
    }
    if (!email.trim() || !password) return;
    setBusy(true); setError('');
    try {
      if (mode === 'signup') await signUpAccount(email.trim(), password, name.trim(), invite.trim());
      else await signInAccount(email.trim(), password);
      window.location.reload();
    } catch (err) {
      setError(err.message || 'Could not sign in. Please try again.');
      setBusy(false);
    }
  }

  const signup = mode === 'signup';
  return (
    <div className="account-panel">
      <h3><CircleUserRound />{t('Sign in to HookYarn')}</h3>
      <div className="auth-tabs" role="tablist" aria-label={t('Account access')}>
        <button type="button" role="tab" aria-selected={mode === 'signin'}
          className={mode === 'signin' ? 'active' : ''} onClick={() => switchMode('signin')}>
          {t('Sign in')}
        </button>
        <button type="button" role="tab" aria-selected={signup}
          className={signup ? 'active' : ''} onClick={() => switchMode('signup')}>
          {t('Create account')}
        </button>
      </div>
      {mode === 'legacy' ? (
        <form className="auth-form" key="legacy" onSubmit={submit}>
          <p>{t('Enter the app password to unlock the AI tools. Your projects stay in this browser.')}</p>
          <label>
            {t('Password')}
            <input type="password" autoComplete="current-password" autoFocus data-autofocus value={password}
              onChange={(e) => setPassword(e.target.value)} maxLength={200} />
          </label>
          <button className="primary" type="submit" disabled={busy || !password}>
            {busy ? <LoaderCircle className="spin" /> : <LogIn />}
            {t(busy ? 'Signing in…' : 'Sign in')}
          </button>
        </form>
      ) : (
        <form className="auth-form" key={mode} onSubmit={submit}>
          <p>{t(signup
            ? 'Create an account with your email to unlock the AI tools. Your projects stay in this browser.'
            : 'Sign in with your email to unlock the AI tools. Your projects stay in this browser.')}</p>
          {signup && <label>
            {t('Name (optional)')}
            <input type="text" autoComplete="name" autoFocus data-autofocus value={name}
              onChange={(e) => setName(e.target.value)} maxLength={60} />
          </label>}
          <label>
            {t('Email')}
            <input type="email" autoComplete="email" autoFocus={!signup} data-autofocus={signup ? undefined : ''}
              value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} required />
          </label>
          <label>
            {t('Password')}
            <input type="password" data-autofocus={signup ? undefined : ''}
              autoComplete={signup ? 'new-password' : 'current-password'} value={password}
              onChange={(e) => setPassword(e.target.value)} maxLength={200} minLength={signup ? 8 : undefined}
              required />
          </label>
          {signup && needsInvite && <label>
            {t('Invite code')}
            <input type="password" autoComplete="off" value={invite}
              onChange={(e) => setInvite(e.target.value)} maxLength={200} required />
          </label>}
          {signup && <small>{t('Use at least 8 characters for the password.')}</small>}
          <button className="primary" type="submit" disabled={busy || !email.trim() || !password}>
            {busy ? <LoaderCircle className="spin" /> : signup ? <UserPlus /> : <LogIn />}
            {t(busy ? (signup ? 'Creating account…' : 'Signing in…') : signup ? 'Create account' : 'Sign in')}
          </button>
        </form>
      )}
      {error && <div className="warning" role="alert">{t(error)}</div>}
      {mode !== 'legacy' && <button className="link" type="button" onClick={() => switchMode('legacy')}>
        {t('Sign in with app password')}
      </button>}
      {onGuest && <button className="link" type="button" onClick={onGuest}>{t('Continue as guest')}</button>}
      <small>{t('You can use the counter and save projects here as a guest. AI tools require sign-in.')}</small>
    </div>
  );
}

export function AccountPanel({ account, onGuest, copyGuest }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  if (!account.signedIn) return <AuthForm onGuest={onGuest} />;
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
