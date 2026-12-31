/* A company has issued a key and opens its registration page. Five people arrive with something.
   Each setting either suggests, filters, checks or proves. Only the last two can be relied on by the server. */
export const ARRIVALS = [
  { id: 'issued', name: 'The key you issued', note: 'With its PIN set', separate: true, uv: true, model: 'approved' },
  { id: 'nopin', name: 'The key you issued, no PIN set', note: 'An older key, used by touch alone', separate: true, uv: false, model: 'approved' },
  { id: 'same', name: 'The same model, bought privately', note: 'With its PIN set', separate: true, uv: true, model: 'approved', stranger: true },
  { id: 'other', name: 'Another model', note: 'With its PIN set', separate: true, uv: true, model: 'other', stranger: true },
  { id: 'phone', name: 'A passkey on a phone', note: 'Through the QR code', separate: true, uv: true, model: null, stranger: true },
  { id: 'device', name: 'A passkey on this computer', note: 'The password manager offers it', separate: false, uv: true, model: null, stranger: true },
];
export const START = { hint: true, separate: false, uv: false, attest: false, record: false };
export function judge(a, s) {
  if (s.separate && !a.separate) return { in: false, by: 'The browser does not offer it.' };
  if (s.uv && !a.uv) return { in: false, by: 'Nobody was checked, so your server refuses it.' };
  if (s.attest && a.model !== 'approved') return { in: false, by: a.model ? 'Your server verifies the model. It is not on your list.' : 'It brings no proof of a model.' };
  if (s.record && a.stranger) return { in: false, by: s.attest ? 'Right model, but not a key you handed out.' : 'It is not in your record of issued keys.' };
  return { in: true, by: '' };
}
/* An issuance record compares something the key proves. Without verified attestation there is nothing to compare. */
export const settle = s => ({ ...s, record: s.record && s.attest });
export const outcome = s => { const t = settle(s); return ARRIVALS.map(a => ({ id: a.id, name: a.name, stranger: Boolean(a.stranger), ...judge(a, t) })); };
