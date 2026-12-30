/**
 * BitcoinKeys library loader for eVias Playhouse
 *
 * Loads vendored @scure/bip39, @scure/bip32 and @noble/hashes bundles
 * plus the BIP39 English wordlist, and exposes a single global `window.BK`
 * used by the Alpine.js component in src/apps/bitcoinkeys.html.
 *
 * All crypto runs client-side — keys never leave the browser.
 **/
import * as bip39 from './vendor/bip39.bundle.mjs';
import * as bip32 from './vendor/bip32.bundle.mjs';
import { sha256 } from './vendor/sha256.bundle.mjs';
import english from './vendor/bip39-english.mjs';

window.BK = {
  bip39,
  wordlist: english,
  HDKey: bip32.HDKey,
  sha256,
};

document.dispatchEvent(new Event('bk:lib-ready'));
