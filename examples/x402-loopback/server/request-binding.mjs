import { createHash } from 'node:crypto';

/**
 * A stable string for any JSON value.
 *
 * JSON.stringify preserves insertion order, so `{a:1,b:2}` and `{b:2,a:1}`
 * serialize differently while being the same request. A client that rebuilds
 * its body between the challenge and the retry — which every HTTP library is
 * free to do — would then be told its payment did not match. Sorting keys is
 * what makes this a property of the request rather than of the serializer.
 */
function canonicalize(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value ?? null);
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(',')}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalize(value[k])}`).join(',')}}`;
}

/**
 * The identity of a billable request.
 *
 * @param {object} a
 * @param {string} a.method  HTTP method, case-insensitive
 * @param {string} a.path    path only — the host is the bridge itself
 * @param {*}      a.body    parsed JSON body, or undefined
 * @returns {string} sha256 hex
 */
export function canonicalRequestHash({ method, path, body }) {
  const h = createHash('sha256');
  // The separator cannot appear in any component, so no two different requests
  // can produce the same input string by running into each other.
  h.update('aifp:request:v1\0');
  h.update(String(method || 'GET').toUpperCase());
  h.update('\0');
  h.update(String(path || '/'));
  h.update('\0');
  h.update(canonicalize(body === undefined ? null : body));
  return h.digest('hex');
}
