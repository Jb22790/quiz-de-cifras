// Simplifica acordes pro cavaco, do jeito que a roda faz de cabeça:
// tira baixo invertido, tensões (9, 11, 13) e alterações do dominante;
// mantém maior/menor, a sétima, a sexta, o diminuto e o meio-diminuto.

const CHORD_RE = /^([A-G][#b]?)(.*?)(?:\/([A-G][#b]?))?$/;

export function simplifyChord(name) {
  const m = name.match(CHORD_RE);
  if (!m) return name;
  const [, root, rawQ] = m;
  let q = rawQ;

  // meio-diminuto: m7(b5), m7b5, m7(5-), ø
  if (/ø/.test(q) || /^(m|min|-)7?\(?(b5|5-)\)?/.test(q)) return root + 'm7(b5)';
  // diminuto: mantém o símbolo que veio (° ou º); "dim" vira °
  const dim = q.match(/^(°|º|dim)/);
  if (dim) return root + (dim[1] === 'dim' ? '°' : dim[1]);

  let minor = false;
  const mm = q.match(/^(min|m(?!aj)|-)/);
  if (mm) { minor = true; q = q.slice(mm[0].length); }

  let aug = false;
  const am = q.match(/^(\+|aug)(?!\d)/);
  if (am) { aug = true; q = q.slice(am[0].length); }
  else if (/^\+7/.test(q)) { aug = true; q = q.slice(1); }

  q = q.replace(/\/7/g, '7')            // C5-/7: jeito do Cifra Club de escrever C7(b5)
    .replace(/\([^)]*\)/g, '')          // (9), (b13), (#5), (4)...
    .replace(/add\d+/g, '')
    .replace(/sus\d*/g, '')
    .replace(/\/\d+/g, '');            // C7/9, C6/9

  let seventh = '';
  const maj = q.match(/7M|7\+|maj7|M7|maj9|M9|Δ/);
  if (maj) seventh = maj[0] === '7+' ? '7+' : '7M';
  else if (/7|13/.test(q)) seventh = '7';

  const sixth = !seventh && /6/.test(q);
  return root + (minor ? 'm' : '') + (aug && !seventh ? '+' : '') + (sixth ? '6' : '') + seventh;
}

// Devolve uma cópia da música com os acordes simplificados e a lista [antes, depois] sem repetição.
// Cada acorde trocado guarda o nome original em `orig`, pra poder des-simplificar depois.
export function simplifySong(song) {
  const out = structuredClone(song);
  const changes = new Map();
  for (const c of allChords(out)) {
    const s = simplifyChord(c.name);
    if (s !== c.name) { changes.set(c.name, s); c.orig = c.name; c.name = s; }
  }
  return { song: out, changes: [...changes] };
}

// Volta os acordes que foram simplificados pros nomes originais.
export function unsimplifySong(song) {
  const out = structuredClone(song);
  for (const c of allChords(out)) {
    if (c.orig) { c.name = c.orig; delete c.orig; }
  }
  return out;
}

export function isSimplified(song) {
  return allChords(song).some(c => c.orig);
}

function allChords(song) {
  return song.stanzas.flatMap(st => st.lines.flatMap(l => l.chords));
}

const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const same = name => simplifyChord(name).replace('7+', '7M').replace('º', '°');
const key = (lyric, chords) => norm(lyric) + '|' + chords.map(c => same(c.name)).join(' ');

// Pega a cifra completa (já lida pelo parser) e guarda os acordes completos como `orig`
// nas frases da música que já está dividida. A frase só recebe se a letra e os acordes
// simplificados baterem, então a estrutura (estrofes, refrão, repetições) fica igual.
export function attachOriginals(song, fullStanzas) {
  const byKey = new Map();
  for (const st of fullStanzas) {
    for (const line of st.lines) {
      if (!line.chords.length) continue;
      const k = key(line.lyric, line.chords);
      if (!byKey.has(k)) byKey.set(k, line.chords);
    }
  }
  const out = structuredClone(song);
  let matched = 0, missed = 0;
  for (const st of out.stanzas) {
    for (const line of st.lines) {
      if (!line.chords.length) continue;
      const full = byKey.get(key(line.lyric, line.chords));
      if (!full) { missed++; continue; }
      matched++;
      line.chords.forEach((c, i) => {
        if (full[i].name !== c.name) c.orig = full[i].name;
      });
    }
  }
  return { song: out, matched, missed };
}
