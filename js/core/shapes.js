// Desenhos de acordes no cavaco (afinação Ré-Sol-Si-Ré, da 4ª corda pra 1ª).
// As posições são calculadas nota por nota a partir da afinação, então todo desenho
// toca exatamente as notas do acorde. A ordem tenta seguir o que a roda mais usa:
// posições baixas, mão fechada e poucas pestanas esticadas.

export const TUNING = [2, 7, 11, 2]; // D G B D (classes de nota, C = 0)
const MAX_FRET = 12;

const NOTES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// Intervalos de cada tipo de acorde. `opt` = nota que pode faltar (a quinta).
const TYPES = {
  '': { tones: [0, 4, 7] },
  m: { tones: [0, 3, 7] },
  '+': { tones: [0, 4, 8] },
  7: { tones: [0, 4, 7, 10], opt: 7 },
  m7: { tones: [0, 3, 7, 10], opt: 7 },
  '7M': { tones: [0, 4, 7, 11], opt: 7 },
  m7M: { tones: [0, 3, 7, 11], opt: 7 },
  6: { tones: [0, 4, 7, 9], opt: 7 },
  m6: { tones: [0, 3, 7, 9], opt: 7 },
  '°': { tones: [0, 3, 6, 9] },
  'm7(b5)': { tones: [0, 3, 6, 10] },
};

// "F#m7" -> { root: 6, type: 'm7' }. Só entende os nomes já simplificados pro cavaco.
export function chordInfo(name) {
  const m = String(name).match(/^([A-G])([#b]?)(.*)$/);
  if (!m) return null;
  const root = (NOTES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? 11 : 0)) % 12;
  let q = m[3].replace('º', '°').replace('7+', '7M');
  if (q === 'dim') q = '°';
  if (!(q in TYPES)) return null;
  return { root, type: q, tones: TYPES[q].tones.map(t => (root + t) % 12), opt: TYPES[q].opt };
}

// Notas (classes) que um desenho toca.
export function shapeNotes(frets) {
  return frets.map((f, i) => (TUNING[i] + f) % 12);
}

function fits(frets, info) {
  const notes = shapeNotes(frets);
  const tones = new Set(info.tones);
  if (!notes.every(n => tones.has(n))) return false;
  const have = new Set(notes);
  const optNote = info.opt == null ? null : (info.root + info.opt) % 12;
  return info.tones.every(t => have.has(t) || t === optNote);
}

function score(frets, info) {
  const fretted = frets.filter(f => f > 0);
  const lo = fretted.length ? Math.min(...fretted) : 0;
  const hi = fretted.length ? Math.max(...fretted) : 0;
  const span = hi - lo;
  const opens = frets.length - fretted.length;
  const optNote = info.opt == null ? null : (info.root + info.opt) % 12;
  const noFifth = optNote != null && !shapeNotes(frets).includes(optNote);
  // dedos: notas presas, mas a casa mais baixa repetida vira pestana (um dedo só)
  const atLo = fretted.filter(f => f === lo).length;
  const fingers = fretted.length - (atLo > 1 ? atLo - 1 : 0);
  return lo * 1.2 + span * 1.5 + fingers * 0.4 + (noFifth ? 1.2 : 0) - (lo <= 3 ? opens * 0.3 : 0);
}

function playable(frets) {
  const fretted = frets.filter(f => f > 0);
  if (!fretted.length) return true;
  const lo = Math.min(...fretted), hi = Math.max(...fretted);
  if (hi - lo > 3) return false;
  if (fretted.length < 4 && hi > 5) return false; // corda solta lá em cima não rola
  return true;
}

const cache = new Map();

// Desenhos vistos em fonte (cifras com cavaco do Cifra Club nas mais tocadas de samba e
// pagode, mestredocavaco.com.br e sonarmusical.com.br), na ordem 4ª-3ª-2ª-1ª e na ordem
// em que aparecem lá. Muitos não têm a fundamental (o baixo fica pro violão), então a
// conferência aceita faltar a fundamental ou a quinta, mas nunca nota de fora do acorde.
// Os que vieram com nome errado no site caem sozinhos nessa conferência.
const SOURCE = `C 2012 | Cm 1011 5345 5545 | C7 2312 | Cm7 5345 | C7M 2002 5455 | C6 2212 | C° 4211
| Cm7(b5) 4311 2314 | D 4234 0234 | Dm 3233 0213 7567 0233 | D7 4214 4534 0214 | Dm7 0213 7567
| E 2102 | Em 5455 2000 2002 2435 | E7 2100 2132 | Em7 2000 2435 | F 3213 | Fm 3113 3546 3111
| F7 3211 1213 | G 5435 0000 | Gm 5335 5333 | G7 3435 3000 | Gm7 5333 | G7M 5434 | A 2222
| Am 2212 7555 | A7 2022 5657 | Am7 7555 | B7 1201 4244 | Bm 4434 4234 | Bm7 4234 9777 | Bb 3333
| Bb7 3133 | Eb 5345 | F6 3210 | F7M 3212 | F#m 4224 4222 | F#7 4322 2324 | C#m7(b5) 5422 3425 2425 | B° 0103`;

// Desenhos do caderno do João (os mesmos da tela Quadradinhos, js/quadradinhos/dados.js).
// É assim que ele toca, então vêm antes de qualquer outra fonte.
const CADERNO = `C 2012 | A7 2022 | Dm 3233 | G7 3435 | D 4234 | B7 4244 | Em 5455 | E 2102
| C#7 3423 | F#m 4224 | F 3213 | D7 4214 | Gm 5335 | C7 5355 | G 5435 | E7 2132 | Am 2212
| A 2222 | F#7 2324 | Bm 4434 | B 4444 | G#7 4546 | C#m 2122 | Cm 5545 | Fm 3113 | F7 1213
| Bbm 3323`;

function sourceOk(frets, info) {
  const notes = shapeNotes(frets);
  if (!notes.every(n => info.tones.includes(n))) return false;
  const have = new Set(notes);
  if (info.tones.length === 3) return info.tones.every(t => have.has(t));
  // acorde de 4 notas: terça e 7ª/6ª/quinta alterada obrigatórias; fundamental e quinta podem faltar
  const must = info.tones.filter(t => t !== info.root && !(info.opt != null && t === (info.root + info.opt) % 12));
  return must.every(t => have.has(t)) && have.size >= 3;
}

const SOURCE_SHAPES = (CADERNO + ' | ' + SOURCE).split('|').map(part => {
  const [name, ...shapes] = part.trim().split(/\s+/);
  const info = chordInfo(name);
  return {
    info,
    shapes: shapes.map(s => [...s].map(Number)).filter(f => sourceOk(f, info)),
  };
});

const same = (a, b) => a.join() === b.join();

// Até `max` desenhos pro acorde, do mais comum pro menos comum.
// Cada desenho é [4ª, 3ª, 2ª, 1ª] com o número da casa (0 = solta).
// Ordem: os da fonte pra esse acorde, depois os mesmos desenhos da fonte arrastados
// pelo braço (sem corda solta), e por fim os calculados.
export function chordShapes(name, max = 4) {
  const key = name + '|' + max;
  if (cache.has(key)) return cache.get(key);
  const info = chordInfo(name);
  const out = [];
  const add = f => { if (out.length < max && !out.some(o => same(o, f))) out.push(f); };
  if (info) {
    const mine = SOURCE_SHAPES.filter(s => s.info.type === info.type);
    for (const s of mine) if (s.info.root === info.root) s.shapes.forEach(add);

    const moved = [];
    for (const s of mine) {
      for (const f of s.shapes) {
        if (f.includes(0)) continue;
        const d = (info.root - s.info.root + 12) % 12;
        // o diminuto se repete a cada 3 casas; os outros, a cada 12
        const step = info.type === '°' ? 3 : 12;
        for (let shift = d % step - 12; shift <= MAX_FRET; shift += step) {
          const g = f.map(x => x + shift);
          if (Math.min(...g) >= 1 && Math.max(...g) <= MAX_FRET) { moved.push(g); break; }
        }
      }
    }
    moved.sort((a, b) => Math.min(...a) - Math.min(...b)).forEach(add);

    const all = [];
    const f = [0, 0, 0, 0];
    const walk = i => {
      if (i === 4) {
        if (playable(f) && fits(f, info)) all.push({ frets: [...f], s: score(f, info) });
        return;
      }
      for (let x = 0; x <= MAX_FRET; x++) { f[i] = x; walk(i + 1); }
    };
    walk(0);
    all.sort((a, b) => a.s - b.s);
    // regiões diferentes do braço primeiro; se faltar, outra inversão na mesma região
    for (const c of all) {
      if (out.some(o => Math.abs(basePos(o) - basePos(c.frets)) < 2)) continue;
      add(c.frets);
    }
    for (const c of all) { if (out.length >= Math.min(3, max)) break; add(c.frets); }
  }
  cache.set(key, out);
  return out;
}

function basePos(frets) {
  const fretted = frets.filter(f => f > 0);
  return fretted.length ? Math.min(...fretted) : 0;
}

// Nome usado pra guardar a escolha: 7+ e 7M, º e ° dividem o mesmo desenho.
export function shapeKey(name) {
  return String(name).replace('7+', '7M').replace('º', '°').replace(/dim$/, '°');
}

// Desenho escrito como texto pra salvar (o ponto separa casas 10, 11, 12).
export const shapeId = frets => frets.join('.');
