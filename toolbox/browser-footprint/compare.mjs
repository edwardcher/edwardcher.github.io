/* Browser Footprint: is it still the same browser? Compares two lists of [signal, value].
   No rarity, no identity and no confidence: this page has nobody to compare you with. */

export const LOOSE = 0.75;   // an example rule: three out of four comparable signals agree

const set = (rows, changes) => rows.map(([k, v]) => [k, k in changes ? changes[k] : v]);
const value = (rows, key) => rows.find(([k]) => k === key)?.[1] ?? null;

const next = (_, a, n) => a + (Number(n) + 1);
const newer = ua => { const known = ua.replace(/((?:Chrome|Version|Firefox|Edg|CriOS|FxiOS)\/)(\d+)/g, next); return known === ua ? ua.replace(/(\/)(\d+)(?!.*\/\d)/, next) : known; };

/* Invented changes to the reader's own values. The page labels every one of them as an example. */
export const EXAMPLES = {
  screen: { name: 'Plug in another screen', tell: 'You are the same person at the same laptop.', make: r => set(r, { Display: value(r, 'Display') === '2560 × 1440 / 24 bit' ? '1920 × 1080 / 24 bit' : '2560 × 1440 / 24 bit', 'Pixel ratio': value(r, 'Pixel ratio') === 1 ? 2 : 1, 'Colour gamut': 'sRGB or unspecified', 'Dynamic range': 'Standard or unspecified' }) },
  update: { name: 'Update the browser', tell: 'It happened overnight. You did nothing.', make: r => set(r, { 'Browser / application': newer(String(value(r, 'Browser / application'))) }) },
  travel: { name: 'Fly to another time zone', tell: 'You are the same person with the same laptop, somewhere else.', make: r => set(r, { 'Time zone': value(r, 'Time zone') === 'Europe/Zurich' ? 'Asia/Singapore' : 'Europe/Zurich' }) },
  private: { name: 'Use a browser that says less', tell: 'You are the same person, with stricter settings.', make: r => set(r, { 'Logical processors': 2, 'Device memory': null, 'Time zone': 'UTC', Network: null, 'Graphics renderer / texture limit': null, Display: '1400 × 900 / 24 bit' }) },
  colleague: { name: 'A colleague with the same laptop', tell: 'Somebody else, with the same model, the same settings and the same updates.', make: r => r.map(x => [...x]) },
};

export function compare(before, after) {
  const rows = before.map(([key, was]) => {
    const now = value(after, key), old = was ?? null;
    return { key, was: old, now, state: old === null && now === null ? 'unavailable' : old === null || now === null ? 'one-sided' : String(old) === String(now) ? 'same' : 'changed' };
  });
  const both = rows.filter(r => r.state === 'same' || r.state === 'changed'), same = rows.filter(r => r.state === 'same');
  return { rows, same: same.length, changed: rows.filter(r => r.state === 'changed').length, oneSided: rows.filter(r => r.state === 'one-sided').length, unavailable: rows.filter(r => r.state === 'unavailable').length,
    comparable: both.length, exact: rows.every(r => r.state === 'same' || r.state === 'unavailable'), loose: both.length > 0 && same.length / both.length >= LOOSE };
}
