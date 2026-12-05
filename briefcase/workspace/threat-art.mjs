// Threat-specific editorial vectors; no credential artwork or external assets.
const shapes={
 phishing:'<rect x="8" y="14" width="65" height="47" rx="5"/><path d="M8 25h65M16 20h3m5 0h3M19 36h35M19 45h23M82 9v39c0 25-34 25-34 5v-5l-8 8"/>',
 recovery:'<path d="M50 8 84 21v24c0 20-15 35-34 45C31 80 16 65 16 45V21Z M49 19l-9 25 15 4-10 29"/><path d="M65 35h25v28H65zM71 35v-8a7 7 0 0 1 14 0"/>',
 session:'<rect x="8" y="15" width="69" height="52" rx="5"/><path d="M8 27h69M16 21h3m5 0h3M20 39h29M20 49h19M57 55l35 0m-10-10 10 10-10 10"/><path d="M35 76h29"/>',
 fragmented:'<rect x="9" y="14" width="32" height="28" rx="4"/><rect x="59" y="58" width="32" height="28" rx="4"/><path d="M41 28h18v13m0 13v18H41M48 42l13 13m0-13L48 55"/>',
 lost:'<rect x="12" y="20" width="64" height="44" rx="5" transform="rotate(-12 44 42)"/><circle cx="32" cy="39" r="7"/><path d="M20 54h26M78 58v17m0 7v2"/>',
 access:'<path d="M15 85V15h51v70M26 85V26l29 8v51M44 54h3M70 45h21m-8-8 8 8-8 8"/>',
 relay:'<rect x="7" y="28" width="29" height="38" rx="4"/><rect x="64" y="28" width="29" height="38" rx="4"/><path d="M14 42h15M14 50h15M71 42h15M71 50h15M36 38h28m-8-7 8 7-8 7M64 57H36m8-7-8 7 8 7"/>',
 enrolment:'<circle cx="35" cy="27" r="13"/><path d="M10 72V60a25 25 0 0 1 50 0v12M65 31h27v27H65zM78 37v15m-7-7h14M65 73h27"/>',
 substitution:'<rect x="9" y="14" width="58" height="69" rx="4"/><path d="M20 29h35M20 42h25M20 55h18M48 63h44m-9-9 9 9-9 9M92 45H70m8-8-8 8 8 8"/>',
 fraud:'<rect x="10" y="23" width="80" height="52" rx="6"/><path d="M10 38h80M20 60h23M70 47l15 28H55zM70 56v8m0 5v1"/>',
 telemetry:'<path d="M8 55h15l9-26 12 45 13-36 9 17h26M65 15l20 20m0-20L65 35"/>',
 drift:'<path d="M12 12v75h77M20 70l19-20 18 6 29-31M20 70l19-12 18 15 29-9"/><path stroke-dasharray="3 5" d="M20 70l66-45"/>'};
const families={passwordless:['phishing','recovery','session'],converged:['fragmented','lost','access'],mfa:['relay','enrolment','recovery'],psd2:['substitution','enrolment','recovery'],psd3:['fraud','telemetry','drift']};
export function threatArt(id,index,t){const c=t.id==='corporate-light'?'#985044':'#D99A83';return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${shapes[families[id][index]]}</g></svg>`;}
export function targetSphere(t){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g fill="none" stroke="${t.accent}" stroke-opacity=".25" stroke-width=".55"><circle cx="50" cy="50" r="47"/><ellipse cx="50" cy="50" rx="23" ry="47"/><ellipse cx="50" cy="50" rx="47" ry="23"/><path d="M3 50h94M50 3v94M10 26h80M10 74h80"/></g></svg>`;}

export function assuranceArt(id,i,t){const motifs={passwordless:['shield','restore','session'],converged:['link','restore','shield'],mfa:['shield','identity','restore'],psd2:['link','identity','restore'],psd3:['shield','signal','signal']};const paths={shield:'<path d="M50 10 82 24v25c0 18-15 33-32 41-17-8-32-23-32-41V24Z M34 48l12 12 22-25"/>',restore:'<path d="M18 42a33 33 0 1 1 13 35M18 20v22h22"/><rect x="42" y="43" width="26" height="24" rx="4"/><path d="M47 43v-8a8 8 0 0 1 16 0v8"/>',session:'<rect x="10" y="17" width="80" height="60" rx="5"/><path d="M10 29h80M35 51l10 10 20-23"/>',link:'<path d="M42 60l-8 8a16 16 0 0 1-23-23l20-20a16 16 0 0 1 23 0M58 40l8-8a16 16 0 0 1 23 23L69 75a16 16 0 0 1-23 0M35 65l30-30"/>',identity:'<circle cx="40" cy="30" r="15"/><path d="M12 80V66a28 28 0 0 1 56 0v14M67 46l9 9 15-18"/>',signal:'<path d="M10 55h20l10-30 15 50 12-30h23M12 85h76"/>'};return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g fill="none" stroke="${t.accent}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${paths[motifs[id][i]]}</g></svg>`;}
