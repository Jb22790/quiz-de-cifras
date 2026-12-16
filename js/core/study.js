// Versão de estudo: a cifra resumida do jeito que vem no Cifra Club (sem repetir
// estrofe nem refrão), com os acordes já simplificados pro cavaco.

import { parseCifra } from './parser.js';
import { simplifySong } from './simplify.js';

// Lê o texto colado e devolve { stanzas } simplificada, ou null se não achou acordes.
// O (2x) fica anotado em `repeat` em vez de duplicar a estrofe.
export function makeStudy(text) {
  const stanzas = parseCifra(text, { expandRepeats: false });
  if (!stanzas.length) return null;
  const { song } = simplifySong({ stanzas });
  return { stanzas: song.stanzas };
}

// Acordes da versão de estudo, sem repetir, na ordem em que aparecem.
export function studyChords(study) {
  const seen = new Set();
  for (const st of study?.stanzas ?? []) {
    for (const line of st.lines) for (const c of line.chords) seen.add(c.name);
  }
  return [...seen].filter(n => n !== 'N.C.');
}
