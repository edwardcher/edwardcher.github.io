# Identity Exposure Observatory

One page with a canvas globe. It asks Have I Been Pwned, MyRecon and Ransomwhere from the browser; a refusal (CORS, limits, outage) is shown.

- `index.html`: globe, sources and list. The colour of a report says only what it lists: passwords or tokens, a breach without them, or an unconfirmed claim. No priority is computed.
- `assess.mjs`: what is reported, claimed, inferred and unknown, then up to three questions about the reader's own business and the next useful action. No score and no verdict. Also the three invented examples.
- MyRecon entries that HIBP already has are left out. Two HIBP breaches of one organisation stay two reports.

Checks: `node --test tests/identity-globe.test.mjs`.
