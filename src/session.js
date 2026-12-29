// Keep the original browser workspace accessible to its owner in guest mode.
export function workspaceKey(account) {
  return account?.signedIn ? 'hookyarn-v2:' + account.scope : 'hookyarn-v1';
}

export async function loadAccount(signal) {
  const response = await fetch('/api/account', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
    redirect: 'error', cache: 'no-store', signal,
  });
  if (!response.ok) throw Error('Account unavailable');
  const account = await response.json();
  if (typeof account?.signedIn !== 'boolean' ||
      (account.signedIn && !/^[0-9a-f]{64}$/.test(account.scope)))
    throw Error('Invalid account');
  return account;
}

// Local-only views may be restored after sign-in. Anything else returns home.
export function entryPath(view) {
  return ['generate', 'import', 'rescue', 'entrim'].includes(view) ? '/?setup=' + view : '/';
}

export async function signIn(password, signal) {
  const response = await fetch('/api/auth', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }), redirect: 'error', cache: 'no-store', signal,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw Error(result.issue || 'Could not sign in. Please try again.');
  return result;
}

export async function signOut() {
  const response = await fetch('/api/auth/signout', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
    redirect: 'error', cache: 'no-store',
  });
  if (!response.ok) throw Error('Sign out failed.');
  return response.json();
}

// Assist and Review are deep inside the tree; they ask Workspace to open the
// sign-in dialog instead of duplicating it.
export function requestSignIn(view = '') {
  window.dispatchEvent(new CustomEvent('hookyarn:signin', { detail: view }));
}
