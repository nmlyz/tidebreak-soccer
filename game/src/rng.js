// Small deterministic random source so screenshot scenes and replays are stable.
export function createRng(seed = 1) {
  let state = (seed >>> 0) || 1;
  return {
    next() {
      state ^= state << 13; state >>>= 0;
      state ^= state >> 17;
      state ^= state << 5; state >>>= 0;
      return state / 4294967296;
    },
    range(low, high) { return low + this.next() * (high - low); },
    pick(items) { return items[Math.floor(this.next() * items.length) % items.length]; },
    chance(probability) { return this.next() < probability; },
  };
}
