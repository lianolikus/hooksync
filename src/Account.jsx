import { useEffect, useState } from 'react';
import { CircleUserRound, LogOut, LogIn, LoaderCircle, UserPlus } from 'lucide-react';
import { t } from './i18n';
import { signInAccount, signUpAccount, signOut } from './session';

// Signing in is Google or an email account. The Google button is always
// shown; when the server has no OAuth client, clicking it explains that.
function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 18 18" width="18" height="18">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z" />
      <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33Z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.59A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z" />
    </svg>
  );
}

const googleFailures = {
  unconfigured: 'Google sign-in is not configured on the server.',
  denied: 'Google sign-in was cancelled.',
  failed: 'Could not sign in with Google. Please try again.',
  conflict: 'This email already has a different Google account linked.',
};

function AuthForm({ onGuest, view }) {
  const [mode, setMode] = useState('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [google, setGoogle] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    const url = new URL(location.href);
    const reason = url.searchParams.get('auth');
    if (reason) {
      if (googleFailures[reason]) setError(googleFailures[reason]);
      url.searchParams.delete('auth');
      history.replaceState(null, '', url);
    }
    fetch('/api/auth', { cache: 'no-store' })
      .then(r => r.json())
      .then(info => { if (alive) setGoogle(!!info?.google); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  function switchMode(next) {
    setMode(next); setError(''); setPassword('');
  }

  async function submit(e) {
    e.preventDefault();
    if (busy || !email.trim() || !password) return;
    setBusy(true); setError('');
    try {
      if (mode === 'signup') await signUpAccount(email.trim(), password, name.trim());
      else await signInAccount(email.trim(), password);
      window.location.reload();
    } catch (err) {
      setError(err.message || 'Could not sign in. Please try again.');
      setBusy(false);
    }
  }

  const signup = mode === 'signup';
  const googleHref = '/api/auth/google' + (view && view !== 'account' ? '?next=' + encodeURIComponent(view) : '');
  return (
    <div className="account-panel">
      <h3><CircleUserRound />{t('Sign in to HookYarn')}</h3>
      <p>{t('Use your Google account or an email and password to unlock the AI tools. Your projects stay in this browser.')}</p>
      <a className="outline google-button" href={googleHref} onClick={(e) => { if (google === false) e.preventDefault(); }}>
        <GoogleMark />
        {t(signup ? 'Sign up with Google' : 'Continue with Google')}
      </a>
      {google === false && <small>{t('Google sign-in is not configured on the server. Use email and password for now.')}</small>}
      <div className="auth-or"><span>{t('or')}</span></div>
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
      <form className="auth-form" key={mode} onSubmit={submit}>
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
        {signup && <small>{t('Use at least 8 characters for the password.')}</small>}
        <button className="primary" type="submit" disabled={busy || !email.trim() || !password}>
          {busy ? <LoaderCircle className="spin" /> : signup ? <UserPlus /> : <LogIn />}
          {t(busy ? (signup ? 'Creating account…' : 'Signing in…') : signup ? 'Create account' : 'Sign in')}
        </button>
      </form>
      {error && <div className="warning" role="alert">{t(error)}</div>}
      {onGuest && <button className="link" type="button" onClick={onGuest}>{t('Continue as guest')}</button>}
      <small>{t('You can use the counter and save projects here as a guest. AI tools require sign-in.')}</small>
    </div>
  );
}

export function AccountPanel({ account, onGuest, copyGuest, view }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  if (!account.signedIn) return <AuthForm onGuest={onGuest} view={view} />;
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
