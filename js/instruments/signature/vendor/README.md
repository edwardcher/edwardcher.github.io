# ML-DSA-65 for browsers that lack it

`ml-dsa-65.mjs` is one function from [noble-post-quantum](https://github.com/paulmillr/noble-post-quantum) 0.8.1, with the parts of noble-hashes 2.5.1 and noble-curves 2.5.2 that it needs. MIT licence, in `LICENSE.txt`.

**Why it is here.** The website is signed with ML-DSA-65. The WebKit 27.2 that ships with macOS has no ML-DSA in Web Crypto, tested on 30 December 2026, and older browsers have none. Without this file, their readers could not check anything. The browser's own implementation is always preferred.

**What it may do.** Verify public signatures, and make one throwaway key on the page to show a forgery. It never handles a key that matters. Its authors make no constant-time promise in JavaScript, which is irrelevant to verification and would matter for signing.

**How it is held to account.** `rules.mjs` pins its SHA-384 and refuses anything else. That file is named by a signed page, so the release signature covers it, and through it this one. `node tests/article-instruments.test.mjs` checks the pin, and checks the library against Node's own ML-DSA and the published signatures.

To rebuild, unminified so that it can be read:

```sh
npm i --ignore-scripts @noble/post-quantum@0.8.1 @noble/hashes@2.5.1 @noble/curves@2.5.2 esbuild@0.25.0
echo "export { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';" > entry.js
npx esbuild entry.js --bundle --format=esm --target=es2022 --legal-comments=inline --outfile=ml-dsa-65.mjs
```
