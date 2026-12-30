/* Where a threat sits: nearer the centre is newer. The page and the PDF share this, so both draw the same radar. */
export const TURN = Math.PI * 2;
export const RINGS = [0.46, 0.72, 1];
export const AREAS = { key: "st", groups: [["data", "Company data"], ["ops", "Operations"], ["trust", "Trust"], ["money", "Money"]] };
export const SECTORS = { key: "sec", groups: [["plat", "AI platforms"], ["agent", "AI agents"], ["supply", "Supply chain"], ["id", "Identity"], ["asst", "AI assistants"], ["ai", "AI attackers"]] };
export const radius = (age) => (age <= 3 ? 0.33 + 0.105 * Math.sqrt(age / 3) : age <= 12 ? 0.49 + ((age - 3) / 9) * 0.19 : Math.min(0.76 + ((age - 12) / 14) * 0.18, 0.95));
