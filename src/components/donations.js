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

    // ── state ──────────────────────────────────────────
    clicked: false,
    donated: false,
    lastAt: null,

    // ── ui state ──────────────────────────────────────────
    showDonations: false,
    showThankYou: false,
    donationsType: null,

    showThinkingMsg: false,
    showDonateMsg: false,
    showThoughtsMsg: false,
    showThoughtToClose: false,
    showCloseMsg: false,
    randCloseMsg: null,
    showPopupMsg: false,
    showClipboardMsg: false,

    openDropdown: false,
    selectedToken: 'SOL',
    selectedTokenName: 'Solana',
    selectedTokenTicker: 'SOL',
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

    reset: function() {
      Alpine.store('donations').clicked = false;
      Alpine.store('donations').donated = false;
      Alpine.store('donations').lastAt = null;
      this.save({});
    },

    load: function(opts) {
      let data = {};
      try {
        data = JSON.parse(localStorage.getItem(DONATIONS_KEY) || '{}');
      } catch {}

      if (!data.lastAt) {
        data.clicked = false;
        data.donated = false;
        data.lastAt = new Date().valueOf();
        this.save(data);
      }

      Alpine.store('donations').clicked = data.clicked;
      Alpine.store('donations').donated = data.donated;
      Alpine.store('donations').lastAt = data.lastAt;
      Alpine.store('donations').randCloseMsg = this.getRandomCloseMsg();

      // auto-display if we have after opt or if no-opts.
      let after = -1;
      if (opts && parseInt(opts['after']) > 0) { // milliseconds (ms), e.g. { after: 10000 }
        after = parseInt(opts['after']);
      } else if (!opts && !data.donated) {
        after = Math.floor(Math.random() * 10001) + 20000;
      }

      if (after > 0) {
        setTimeout(() => this.openDonations(), after);
      }
    },

    save: function(data) {
      localStorage.setItem(DONATIONS_KEY, JSON.stringify(data || '{}'));
    },

    openDonations: function(app) {
      Alpine.store('donations').showDonations = true;
      Alpine.store('donations').donationsType = app;

      setTimeout(() => Alpine.store('donations').showThinkingMsg = true, 3000);
      setTimeout(() => {
        Alpine.store('donations').showThinkingMsg = false;
        Alpine.store('donations').showThoughtsMsg = true;
        setTimeout(() => Alpine.store('donations').showDonateMsg = true, 1000);
      }, 7000);
      setTimeout(() => Alpine.store('donations').showThinkingClose = true, 20000);
      setTimeout(() => {
        Alpine.store('donations').showThoughtToClose = true;
        Alpine.store('donations').showThinkingClose = false;
      }, 25000);
      setTimeout(() => {
        Alpine.store('donations').showCloseMsg = true;
      }, 25500);
    },

    denyDonation: function() {
      Alpine.store('donations').showDonations = false;
    },

    clickDonation: function(type) {
      if (type === "crypto") {
        const paymentUrl = this.donationsByToken[this.selectedToken].url;
        console.log("url: ", paymentUrl);
        if (! window.open(paymentUrl, '_blank')) {
          // Popup blocked, show message.
          Alpine.store('donations').showPopupMsg = true;
          return false;
        }
      } else if (! window.open('https://www.buymeacoffee.com/evias', '_blank')) {
        // Popup blocked, show message.
        Alpine.store('donations').showPopupMsg = true;
        return false;
      }

      const clicked = true;
      const lastAt = new Date().valueOf();
      const showDonations = false;
      this.save({
        clicked,
        lastAt,
        donated: this.donated,
      });

      Alpine.store('donations').showThankYou = true;
      return false;
    },

    copyRecipientAddress: async function() {
      const addr = this.recipientAddress;
      try {
        await navigator.clipboard.writeText(addr);
        Alpine.store('donations').showClipboardMsg = true;
      }
      catch {}
      finally {
        setTimeout(() => Alpine.store('donations').showClipboardMsg = false, 3000);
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
