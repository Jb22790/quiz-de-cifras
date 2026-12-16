// Tela "Estudar": cifra resumida (como no Cifra Club), acordes simplificados pro cavaco
// e os desenhos de cada acorde lá em cima. Pensada mais pra tela do computador.

import { h } from './dom.js';
import { cifraLine } from './cifra.js';
import { makeStudy, studyChords } from '../core/study.js';
import { chordShapes, shapeKey, shapeId } from '../core/shapes.js';

export function render(root, ctx, id) {
  const song = ctx.getSong(id);
  if (!song) { ctx.go('#/'); return; }
  document.body.classList.add('wide');

  const draw = () => {
    root.replaceChildren(song.study ? view() : pasteScreen(false));
  };

  function top(extra) {
    return h('div', { class: 'top' },
      h('button', { class: 'ico', 'aria-label': 'Voltar', onclick: () => ctx.go('#/') }, '←'),
      h('div', { class: 'title' }, '📖 ', song.title),
      extra ?? h('div', { style: 'width:40px' }));
  }

  function pasteScreen(canCancel) {
    const area = h('textarea', {
      class: 'field', wrap: 'off', spellcheck: false, autocapitalize: 'off', autocomplete: 'off',
      placeholder: 'Cole aqui a cifra do jeito que está no Cifra Club…',
    });
    const go = () => {
      const study = makeStudy(area.value);
      if (!study) { ctx.toast('Não encontrei acordes nesse texto'); return; }
      song.study = study;
      ctx.putSong(song);
      draw();
    };
    setTimeout(() => area.focus(), 50);
    return h('section', { class: 'screen study' },
      top(),
      h('div', { class: 'label' }, 'Resumir pra estudar'),
      h('p', { class: 'hint left' }, 'Cole a cifra resumida, do jeito que vem no Cifra Club (o refrão aparece uma vez só). Eu simplifico os acordes pro cavaco e mostro os desenhos. A música completa do jogo não muda.'),
      area,
      h('div', { class: 'row2' },
        canCancel && h('button', { class: 'btn sec', onclick: draw }, 'Cancelar'),
        h('button', { class: 'btn', onclick: go }, '🪕 Resumir e simplificar')));
  }

  function view() {
    const names = studyChords(song.study);
    return h('section', { class: 'screen study' },
      top(h('button', { class: 'ico', 'aria-label': 'Colar de novo', title: 'Colar a cifra de novo', onclick: () => root.replaceChildren(pasteScreen(true)) }, '✎')),
      h('div', { class: 'shapes' }, names.map(shapeCard)),
      h('p', { class: 'hint' }, '‹ › troca o desenho. O escolhido fica salvo pra todas as músicas.'),
      h('div', { class: 'study-cifra' }, song.study.stanzas.map(st => h('div', { class: 'sst' },
        (st.name || st.repeat) && h('div', { class: 'sst-h' }, st.name, st.repeat && h('span', { class: 'badge' }, `${st.repeat}x`)),
        st.lines.map(line => cifraLine(line))))));
  }

  function shapeCard(name) {
    const shapes = chordShapes(name);
    const card = h('div', { class: 'shape' });
    const fill = () => {
      const saved = ctx.state.prefs.shapes[shapeKey(name)];
      const i = Math.max(0, shapes.findIndex(f => shapeId(f) === saved));
      const pick = d => () => {
        const next = (i + d + shapes.length) % shapes.length;
        ctx.commit(st => { st.prefs.shapes[shapeKey(name)] = shapeId(shapes[next]); });
        fill();
      };
      card.replaceChildren(...[
        h('b', null, name),
        shapes.length ? diagram(shapes[i]) : h('div', { class: 'noshape' }, 'sem desenho'),
        shapes.length > 1 && h('div', { class: 'nav' },
          h('button', { 'aria-label': 'Desenho anterior', onclick: pick(-1) }, '‹'),
          h('small', null, `${i + 1}/${shapes.length}`),
          h('button', { 'aria-label': 'Próximo desenho', onclick: pick(1) }, '›')),
      ].filter(Boolean));
    };
    fill();
    return card;
  }

  draw();
}

// Diagrama do braço: 4ª corda (Ré grave) à esquerda, 1ª corda à direita.
const NS = 'http://www.w3.org/2000/svg';
function svg(tag, attrs, text) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text != null) el.textContent = text;
  return el;
}

export function diagram(frets) {
  const fretted = frets.filter(f => f > 0);
  const hi = fretted.length ? Math.max(...fretted) : 0;
  const lo = fretted.length ? Math.min(...fretted) : 0;
  const start = hi <= 5 ? 1 : lo;
  const ROWS = 5, X0 = 22, DX = 18, Y0 = 22, DY = 20;
  const W = X0 + DX * 3 + 16, H = Y0 + DY * ROWS + 22;
  const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'diagram', role: 'img', 'aria-label': frets.join(' ') });
  for (let r = 0; r <= ROWS; r++) {
    root.append(svg('line', { x1: X0, x2: X0 + DX * 3, y1: Y0 + r * DY, y2: Y0 + r * DY, class: r === 0 && start === 1 ? 'nut' : 'fret' }));
  }
  for (let s = 0; s < 4; s++) {
    root.append(svg('line', { x1: X0 + s * DX, x2: X0 + s * DX, y1: Y0, y2: Y0 + ROWS * DY, class: 'str' }));
  }
  if (start > 1) root.append(svg('text', { x: X0 - 8, y: Y0 + DY / 2 + 4, class: 'pos', 'text-anchor': 'end' }, `${start}ª`));
  // pestana: a casa mais baixa em várias cordas seguidas, sem corda solta no meio
  const atLo = frets.map((f, s) => f === lo && lo > 0 ? s : -1).filter(s => s >= 0);
  const barre = atLo.length > 1 && frets.slice(atLo[0], atLo.at(-1) + 1).every(f => f >= lo);
  if (barre) {
    const y = Y0 + (lo - start + 0.5) * DY;
    root.append(svg('rect', { x: X0 + atLo[0] * DX - 6, y: y - 6, width: (atLo.at(-1) - atLo[0]) * DX + 12, height: 12, rx: 6, class: 'dot' }));
  }
  frets.forEach((f, s) => {
    const x = X0 + s * DX;
    if (f === 0) root.append(svg('circle', { cx: x, cy: Y0 - 9, r: 4.5, class: 'open' }));
    else if (!(barre && f === lo)) root.append(svg('circle', { cx: x, cy: Y0 + (f - start + 0.5) * DY, r: 7, class: 'dot' }));
    root.append(svg('text', { x, y: H - 4, class: 'num', 'text-anchor': 'middle' }, String(f)));
  });
  return root;
}
