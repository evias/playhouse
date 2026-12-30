/**
 * Client-side components' Alpine Stores
 * Enables re-use for alpine stores across different apps/games.
 */
(function(){

document.addEventListener('alpine:init', () => {
  /**
   * Alpine.js Donations Component for eVias Playhouse
   *
   * - $store("donations")
   *
   * TODO: donation backend + save-discard for supporters.
   **/
  const DONATIONS_KEY = 'evias/playhouse/donations/v1';
  Alpine.store('donations', {
    // ── config ─────────────────────────────────────────
    donationsByToken: {
      'SOL': {
        'address': 'D7bDJXMsEqhPYoU3Kmqf32an6X6D7qcRn64qqewJsViT',
        'url': 'solana:D7bDJXMsEqhPYoU3Kmqf32an6X6D7qcRn64qqewJsViT?amount=0.1&label=Donate%20to%20eVias&message=Donation%20from%20Playhouse',
      },
      'ETH': {
        'address': '0x7a846fd5Daa4b904caF7C59f866bb906153305D2',
        'url': 'ethereum:0x7a846fd5Daa4b904caF7C59f866bb906153305D2@1?value=3000000000000000',
      },
      'BTC': {
        'address': 'bc1qcjg6rruz85jtkaqf6w0q2hwjsann73aa33v85e',
        'url': 'bitcoin:bc1qcjg6rruz85jtkaqf6w0q2hwjsann73aa33v85e',
      },
      'eth.USDC': {
        'address': '0x7a846fd5Daa4b904caF7C59f866bb906153305D2',
        'url': 'ethereum:0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48@1/transfer?address=0x7a846fd5Daa4b904caF7C59f866bb906153305D2&uint256=3000',
      },
      'sol.USDC': {
        'address': 'DxxJz2eCWfBFrbujZVxACvfeg8MPDZs9Hfb2yXzx8i21',
        'url': 'solana:DxxJz2eCWfBFrbujZVxACvfeg8MPDZs9Hfb2yXzx8i21?amount=5&spl-token=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&label=Donate%20to%20eVias&message=Donation%20from%20Playhouse',
      },
      'sol.EURC': {
        'address': 'GrTuBM5osJxritN4Eye5uEF4VVbVgbM7V8qnz65J3XFr',
        'url': 'solana:GrTuBM5osJxritN4Eye5uEF4VVbVgbM7V8qnz65J3XFr?amount=5&spl-token=HzwqbKZw8HxMN6bF2yFZNrht3c2iXXzpKcFu7uBEDKtr&label=Donate%20to%20eVias&message=Donation%20from%20Playhouse',
      },
    },
    closeMessages: [
      `I'll donate "next week"`,
      `Submit: zero dollars`,
      `Not now - open source will survive... probably`,
      `Maybe later™`,
      `Close, regret later`,
    ],
    defaultSelectedToken: 'BTC',

    // ── state ───────────────────────────────────────────────
    clicked: false,
    lastAt: null,
    cntActions: 0,
    enableActions: false,

    // ── ui state ────────────────────────────────────────────
    showTipJar: true,
    showDonations: false,
    showThankYou: false,
    donationsType: null,
    showCloseMsg: false,
    randCloseMsg: null,
    showPopupMsg: false,
    showDonationQR: false,
    showDonationLink: false,
    expandTipJar: false,

    // ── ui effects ──────────────────────────────────────────
    showThinkingMsg: false,
    showDonateMsg: false,
    showThoughtsMsg: false,
    showThoughtToClose: false,
    showClipboardMsg: false,

    // ── ui data ─────────────────────────────────────────────
    openDropdown: false,
    selectedToken: 'BTC',
    selectedTokenName: 'Bitcoin',
    selectedTokenTicker: 'BTC',
    donationQrDataUrl: '',
    availableTokens: [
      { id: 'SOL',  label: 'Solana', ticker: 'SOL'   },
      { id: 'ETH',  label: 'Ethereum', ticker: 'ETH' },
      { id: 'BTC',  label: 'Bitcoin', ticker: 'BTC'  },
      { id: 'eth.USDC', label: 'USDC', ticker: 'USDC'      }, // USDC on Ethereum
      { id: 'sol.USDC', label: 'USDC', ticker: 'USDC'      }, // USDC on Solana
      { id: 'sol.EURC', label: 'EURC', ticker: 'EURC'      }, // EURC on Solana
    ],

    get recipientAddress() {
      const conf = this.donationsByToken[this.selectedToken];
      return conf.address;
    },

    get recipientAddressFormat() {
      const addr = this.recipientAddress;
      return addr.substr(0, 6) + '...' + addr.substr(-8);
    },

    get donationQrBase64() {
      return this.donationQrDataUrl;
    },

    get donationLink() {
      return this.donationsByToken[this.selectedToken].url;
    },

    get cryptoDonationNetwork() {
      switch (this.selectedToken) {
      default:
      case 'SOL':
      case 'sol.USDC':
      case 'sol.EURC':
        return 'Solana';

      case 'ETH':
      case 'eth.USDC':
        return 'Ethereum';

      case 'BTC':
        return 'Bitcoin';
      }
    },

    get shortenedDonationLink() {
      const [ _, scheme, addr ] = this.donationLink.match(/^([a-zA-Z0-9]+)\:(\w+)(.*)$/);
      const short = addr.substr(0, 6) + '...' + addr.substr(-4);
      return `${scheme}:${short}`;
    },

    reset: function() {
      Alpine.store('donations').clicked = false;
      Alpine.store('donations').lastAt = null;
      this.save({});

      // also reset UI
      this.showThinkingMsg = false;
      this.showThoughtsMsg = false;
      this.showDonateMsg   = false;
      this.showThinkingClose = false;
      this.showThoughtToClose = false;
      this.showCloseMsg = false;

      this.showDonationQR = false;
      this.showDonationLink = false;
    },

    // load initializes the donations widgets, and accepts options:
    // - after: number, sets the delay (ms) after which the donations popup
    //          automatically opens, set to -1 to disable auto-display.
    // - actions: bool, sets whether actions are counted everytime the method
    //            maybeOpenDonations is called.
    // - default: string, sets the default selected token for donations.
    load: function(opts) {
      let data = {};
      try {
        data = JSON.parse(localStorage.getItem(DONATIONS_KEY) || '{}');
      } catch {}

      if (!data.lastAt) {
        data.clicked = false;
        data.lastAt = new Date().valueOf();
        this.save(data);
      }

      Alpine.store('donations').clicked = data.clicked;
      Alpine.store('donations').lastAt = data.lastAt;
      Alpine.store('donations').randCloseMsg = this.getRandomCloseMsg();

      // auto-display if we have after opt or if no-opts.
      let after = Math.floor(Math.random() * 10001) + 20000;
      if (opts && !isNaN(parseInt(opts['after']))) { // milliseconds (ms), e.g. { after: 10000 }
        after = parseInt(opts['after']);
      }

      // count actions and display randomly after 2 or 3.
      let actions = false;
      if (opts && opts['actions'] === true) {
        actions = (Alpine.store('donations').enableActions = true);
      }

      // overwrites default selected token per-app (if desired).
      if (opts && opts['default'] && opts['default'].length) {
        if (this.availableTokens.some(v => v.id === opts['default'])) {
          this.defaultSelectedToken = opts['default'];
        }
      }
      if (t = this.availableTokens.find(
        v => v.id === this.defaultSelectedToken
      )) {
        this.selectedToken = t.id;
        this.selectedTokenName = t.label;
        this.selectedTokenTicker = t.ticker;
      }

      if (after > 0) {
        setTimeout(() => this.openDonations(), after);
      }
    },

    save: function(data) {
      localStorage.setItem(DONATIONS_KEY, JSON.stringify(data || '{}'));
    },

    maybeOpenDonations: function(app, opts) {
      if (!this.enableActions) {
        return this.openDonations(app, opts);
      }

      // show donations after 2 or 3 actions, randomly.
      const s = Math.floor(Math.random() * (3 - 2 + 1)) + 2;
      if (++this.cntActions % s === 0) {
        setTimeout(() => this.openDonations(app, opts), 300);
      }
    },

    openDonations: function(app, opts) {
      this.showDonations = true;
      this.donationsType = app;

      // auto-display if we have after opt or if no-opts.
      let close = 25500;
      if (opts && parseInt(opts['close']) > 0) { // milliseconds (ms), e.g. { close: 10000 }
        close = parseInt(opts['close']);
      }

      // "thoughts" effect
      setTimeout(() => this.showThinkingMsg = true, 3000);
      setTimeout(() => {
        this.showThinkingMsg = false;
        this.showThoughtsMsg = true;
        setTimeout(() => this.showDonateMsg = true, 1000);
      }, 7000); // 4s "thinking"
      setTimeout(() => {
        this.showThinkingClose = true
      }, close);
      setTimeout(() => {
        this.showThoughtToClose = true;
        this.showThinkingClose = false;
      }, close + 5000); // 5s "thinking"
      setTimeout(() => {
        this.showCloseMsg = true;
      }, close + 5500);
    },

    denyDonation: function() {
      this.showDonations = false;
      this.reset();
    },

    useOtherCrypto: function() {
      this.showDonationQR = false;
      this.showDonationLink = false;
    },

    tipCookie: function() {
      window.open('https://www.buymeacoffee.com/evias', '_blank');
      return false;
    },

    donateCookie: async function() {
      if (! window.open('https://www.buymeacoffee.com/evias', '_blank')) {
        // Popup blocked, show message.
        this.showPopupMsg = true;
        return false;
      }

      this.saveDonation();
      return false;
    },

    donateByLink: async function() {
      const url = this.donationLink;
      if (! window.open(url, '_blank')) {
        // Popup blocked, show message.
        this.showPopupMsg = true;
        return false;
      }

      this.saveDonation();
      return false;
    },

    donateCrypto: async function() {
      this.donationQrDataUrl = await this.generateQR(
        this.donationsByToken[this.selectedToken].url
      );

      this.showDonationQR = true;
      this.showDonationLink = true;

      return false;
    },

    saveDonation: function() {
      const clicked = true;
      const lastAt = new Date().valueOf();
      this.save({
        clicked,
        lastAt,
      });

      this.showDonations = false;
      this.showThankYou = true;
      this.reset();
    },

    generateQR: async function(url) {
      return await QRCode.toDataURL(url, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: 256,
      });
    },

    copyDonationLink: async function() {
      const url = this.donationsByToken[this.selectedToken].url;
      try {
        await navigator.clipboard.writeText(url);
        this.showClipboardMsg = true;
      }
      catch {}
      finally {
        setTimeout(() => this.showClipboardMsg = false, 3000);
      }
    },

    getRandomCloseMsg: function() {
      // FIXME: @putout/minify replace Math.floor with `~~` which is why I am using double parenthesis
      // in the Math.floor call, to avoid a precedence bug in putout due to this transformation.
      // FIXME: `~~` is *not* a valid replacement for Math.floor, move from putout or disable.
      const raw = Math.random();
      const r = Math.floor((raw * this.closeMessages.length));
      // console.log("close: ", this.closeMessages[r], this.closeMessages.length, r);
      // console.log("raw:", raw, "r:", r, "len:", this.closeMessages.length,
      //         "patched:", Object.getOwnPropertyDescriptor(Math, "random")?.writable === false,
      //         "frame:", window === window.top ? "top" : "iframe");
      return this.closeMessages[r] || this.closeMessages[0];
    }
  });
});

})();
