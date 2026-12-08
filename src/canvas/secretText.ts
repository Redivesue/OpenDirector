/** Display-only masking for credentials a user pasted into chat. Stored text is never changed.
 * Rules judge shape, not vendor lists, and prefer missing a key to hiding an ID the user needs:
 * a bare lowercase, hex or UUID key with nothing naming it looks like our own IDs and stays visible. */

// A label, then "is" / ":" / "=" (or a space after "bearer"), then the value. Chinese words are
// escaped to keep UI copy out of source: the escapes spell "secret key" (two spellings) and "is".
const CONTEXT =
  /((?<![A-Za-z])(?:api[ _-]?key|access[ _-]?key|secret(?:[ _-]?key)?|token|password|key|ak|sk|bearer|\u5bc6\u94a5|\u79d8\u94a5)\s*(?:\u662f|\u4e3a|[:：=]|(?<=bearer)\s)\s*)([A-Za-z0-9._-]{16,})/gi;
const TOKEN = /[A-Za-z0-9][A-Za-z0-9_-]*[A-Za-z0-9]/g;
const PREFIX = /^[A-Za-z]{2,8}[-_]/;

const mixed = (value: string) => /[A-Za-z]/.test(value) && /\d/.test(value);
const longest = (value: string) => Math.max(...value.split(/[-_]/).map((part) => part.length));

function looksLikeSecret(token: string): boolean {
  const body = token.replace(PREFIX, "");
  if (body !== token && longest(body) >= 16 && body.replace(/[-_]/g, "").length >= 20 && mixed(body))
    return true;
  return token.split(/[-_]/).some((part) =>
    part.length >= 24 && /[A-Z]/.test(part) && /[a-z]/.test(part) && /\d/.test(part));
}

export function maskSecret(value: string): string {
  return value.length >= 12 ? `${value.slice(0, 4)}…${value.slice(-4)}` : `${value.slice(0, 2)}…`;
}

export function maskSecrets(text: string): string {
  return text
    .replace(CONTEXT, (_, label: string, value: string) => label + maskSecret(value))
    .replace(TOKEN, (token) => looksLikeSecret(token) ? maskSecret(token) : token);
}
