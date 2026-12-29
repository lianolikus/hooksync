// Identity comes from a server-verified session cookie (see session.ts).
// Only an opaque scope and a creation date leave this module; no email,
// identity provider tokens, credentials, patterns or photos are stored server-side.
export async function account(owner: string) {
  const key = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('hookyarn:' + owner));
  const scope = Array.from(new Uint8Array(key), n => n.toString(16).padStart(2, '0')).join('');
  return { signedIn: true, scope, name: '', email: '', createdAt: '' };
}
