// Identity comes from a server-verified session cookie (see session.ts).
// Only an opaque scope, display name and email of the account holder leave
// this module; no password hashes, patterns or photos are stored server-side.
export type Profile = { name?: string; email?: string; createdAt?: string };

export async function account(owner: string, profile: Profile = {}) {
  const key = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('hookyarn:' + owner));
  const scope = Array.from(new Uint8Array(key), n => n.toString(16).padStart(2, '0')).join('');
  return {
    signedIn: true, scope,
    name: profile.name || '', email: profile.email || '', createdAt: profile.createdAt || '',
  };
}
