# Legacy `libs` browserify entry

`index.js` is the browserify entry for the standalone page’s `libs` global (bitcoinjs-lib, buffer, kjua, etc.).

**`bitcoinjs-lib`** is pinned in the root `package.json` to commit [`ac212f04`](https://github.com/iancoleman/bitcoinjs-lib/commit/ac212f04e81313ddfda7ed28856ac6c7dfbe6f75) on Ian Coleman’s fork (`v3.3.2_16bit`). That fork keeps 16-bit biginteger behavior the legacy UI still depends on; npm’s stock `3.3.2` is not a drop-in replacement.

Root `npm ci` runs `postinstall` (`npm ci --prefix libs/combined`) so this tree and `libs/combined/package-lock.json` are installed offline from the npm cache. Build output:

```bash
npm ci
npm run build:libs
```