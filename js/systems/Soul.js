// L'anima: oggetto di default del giocatore. corruption 0..100 (parte oscura).
class Soul {
  constructor() { this.corruption = 80; }
  get c() { return this.corruption / 100; }
  shift(d) { this.corruption = U.clamp(this.corruption + d, 0, 100); }
  get ending() { return this.corruption >= 75 ? 'dark' : this.corruption <= 25 ? 'light' : 'balance'; }
  get color() { return U.mix('#fff3b0', '#2a0638', this.c); }
  get glow() { return U.mix('#fffbe0', '#ff1744', this.c); }
  get label() { return `Anima: ${Math.round(this.corruption)}% oscura / ${Math.round(100 - this.corruption)}% pura`; }
}
