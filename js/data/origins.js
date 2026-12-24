// Origini del Passato — scelta esclusivamente narrativa e descrittiva (stile Souls / Bloodborne).
// NON modifica statistiche, attributi, equipaggiamento, abilità, bilanciamento o difficoltà.
const CHARACTER_ORIGINS = [
  {
    id: 'nobile_decaduto',
    name: 'Nobile decaduto',
    desc: 'Un tempo apparteneva a una casata rispettata, ormai cancellata dalla storia. Ha conosciuto il privilegio, il potere e la loro inevitabile caduta.',
    svg: '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M7 24L5 12l7 6 6-9 6 9 7-6-2 12z" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/><path d="M18 9l-1.6 6.2L18 24" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="2 2" opacity=".75"/><path d="M9 27h18M12 30h12" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><circle cx="18" cy="6.5" r="1.3" fill="currentColor" opacity=".85"/></svg>'
  },
  {
    id: 'figlio_ceneri',
    name: 'Figlio delle ceneri',
    desc: 'Proviene da una terra devastata, dove la vita ha imparato a sopravvivere tra rovine e cenere. Non ricorda più cosa significhi vivere senza conoscere la perdita.',
    svg: '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M6 28h24M9 28v-8l4-5 3 4M27 28v-10l-4-4-2 5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 25c-2.6-3-2.5-6.4 0-9.6 2.5 3.2 2.6 6.6 0 9.6z" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M18 11V7M13.5 13l-2-2.5M22.5 13l2-2.5" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" opacity=".8"/></svg>'
  },
  {
    id: 'studioso_dimenticato',
    name: 'Studioso dimenticato',
    desc: 'Ha dedicato la propria esistenza alla ricerca della conoscenza, inseguendo segreti che avrebbero dovuto rimanere sepolti. Il sapere, tuttavia, ha sempre un prezzo.',
    svg: '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M6 26V11c4-2 8.2-2 12 1 3.8-3 8-3 12-1v15c-4-1.8-8.2-1.8-12 1-3.8-2.8-8-2.8-12-1z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M18 12v15" fill="none" stroke="currentColor" stroke-width="1.15" opacity=".75"/><circle cx="18" cy="8" r="4.2" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="18" cy="8" r="1.4" fill="currentColor"/><path d="M10.5 17.5h4M10.5 21h4M21.5 17.5h4M21.5 21h4" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" opacity=".7"/></svg>'
  },
  {
    id: 'errante_senza_patria',
    name: 'Errante senza patria',
    desc: 'Non possiede una casa, una famiglia o un luogo al quale tornare. Ha attraversato terre sconosciute, imparando a convivere con la solitudine.',
    svg: '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="11" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".75"/><path d="M18 4l2.7 11.3L32 18l-11.3 2.7L18 32l-2.7-11.3L4 18l11.3-2.7z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><circle cx="18" cy="18" r="2.2" fill="currentColor" opacity=".85"/><path d="M10.5 10.5l2.8 2.8M25.5 25.5l-2.8-2.8M25.5 10.5l-2.8 2.8M10.5 25.5l2.8-2.8" fill="none" stroke="currentColor" stroke-width="1" opacity=".55"/></svg>'
  },
  {
    id: 'devoto_rinnegato',
    name: 'Devoto rinnegato',
    desc: 'Un tempo affidava la propria esistenza a qualcosa di più grande di sé. Quando la sua fede è crollata, non gli è rimasto altro che il vuoto.',
    svg: '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M11 29V18c0-5.4 3.2-9.5 7-11 3.8 1.5 7 5.6 7 11v11" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><path d="M9.5 13.5a9.2 9.2 0 0 1 6.2-8.2M20.3 5.3a9.2 9.2 0 0 1 6.2 8.2" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" opacity=".8"/><path d="M18 11v14M13.5 19h9M8 29h20" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/><path d="M15.8 14.5l4.4 9" fill="none" stroke="currentColor" stroke-width="1.1" opacity=".65"/></svg>'
  },
  {
    id: 'sopravvissuto',
    name: 'Sopravvissuto',
    desc: 'Non è un eroe, né qualcuno destinato alla grandezza. È semplicemente una persona che, nonostante tutto, è riuscita a continuare a vivere.',
    svg: '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="10.2" fill="none" stroke="currentColor" stroke-width="1.3" opacity=".82"/><path d="M10.5 25.5L25 10l2.2-1.2-1.2 2.2L12.5 26.5" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.5 19.5l5 5M8.8 27.2l2.8-2.8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><path d="M21 14l1.5 1.5" fill="none" stroke="currentColor" stroke-width="1.1" opacity=".75"/></svg>'
  }
];

const DEFAULT_ORIGIN_ID = 'sopravvissuto';
const ORIGIN_BY_ID = Object.create(null);
for (const origin of CHARACTER_ORIGINS) ORIGIN_BY_ID[origin.id] = origin;

function resolveOrigin(id) {
  return (id && ORIGIN_BY_ID[id]) || ORIGIN_BY_ID[DEFAULT_ORIGIN_ID];
}

window.CHARACTER_ORIGINS = CHARACTER_ORIGINS;
window.ORIGIN_BY_ID = ORIGIN_BY_ID;
window.DEFAULT_ORIGIN_ID = DEFAULT_ORIGIN_ID;
window.resolveOrigin = resolveOrigin;
