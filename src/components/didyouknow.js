/**
 * Client-side components' Alpine Stores
 * Enables re-use for alpine stores across different apps/games.
 */
(function(){

document.addEventListener('alpine:init', () => {
  /**
   * Alpine.js DidYouKnow Component for eVias Playhouse
   *
   * - $store("didyouknow")
   **/
  Alpine.store('didyouknow', {
    index: 0,
    facts: [],

    get fact() {
      return this.facts[(this.index || 0) % this.facts.length];
    },

    load: function(facts) {
      if (!facts || !facts.length) {
        throw new Error("Missing facts parameter for DidYouKnow.load().");
      }

      this.facts = [...(facts.filter(
        v => !!v.text && v.text.length > 0
      ))];

      if (!this.facts.length) {
        throw new Error("Invalid facts parameter for DidYouKnow.load().");
      }
    },

    nextFact: function() {
      this.index = ((this.index || 0) + 1) % this.facts.length;
    }
  });
});

})();
