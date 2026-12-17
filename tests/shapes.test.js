import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chordShapes, chordInfo, shapeNotes } from '../js/core/shapes.js';

const ROOTS = ['C', 'C#', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const TYPES = ['', 'm', '7', 'm7', '7M', '7+', '6', 'm6', '°', 'º', 'm7(b5)', '+'];

// Confere nota por nota: todo desenho só toca notas do acorde. Tríade tem as 3 notas.
// Acorde de 4 notas pode ficar sem a fundamental ou sem a quinta (como a roda toca),
// mas nunca sem a terça e a 7ª/6ª.
for (const r of ROOTS) {
  for (const t of TYPES) {
    const name = r + t;
    test(`desenhos de ${name} tocam as notas certas`, () => {
      const info = chordInfo(name);
      assert.ok(info, name);
      const shapes = chordShapes(name);
      assert.ok(shapes.length >= 1, `${name} sem desenho`);
      const fifth = (info.root + 7) % 12;
      const optional = t => info.tones.length === 4 && (t === info.root || (info.opt === 7 && t === fifth));
      for (const f of shapes) {
        const notes = shapeNotes(f);
        assert.ok(notes.every(n => info.tones.includes(n)), `${name} ${f} toca nota fora`);
        for (const tone of info.tones) {
          if (optional(tone)) continue;
          assert.ok(notes.includes(tone), `${name} ${f} sem a nota ${tone}`);
        }
        assert.ok(new Set(notes).size >= 3, `${name} ${f} com nota de menos`);
        const fretted = f.filter(x => x > 0);
        if (fretted.length) assert.ok(Math.max(...fretted) - Math.min(...fretted) <= 3, `${name} ${f} abre demais a mão`);
      }
    });
  }
}

test('afinação Ré-Sol-Si-Ré: tudo solto é G', () => {
  assert.deepEqual(shapeNotes([0, 0, 0, 0]), [2, 7, 11, 2]);
  assert.ok(chordShapes('G').some(f => f.join('') === '0000'));
});

test('acorde que não conheço não ganha desenho', () => {
  assert.equal(chordInfo('N.C.'), null);
  assert.deepEqual(chordShapes('C9'), []);
});

test('fora do caderno, primeiro desenho é o que o Cifra Club mostra', () => {
  const first = n => chordShapes(n)[0].join('');
  assert.equal(first('C'), '2012');
  assert.equal(first('G'), '5435');
  assert.equal(first('G7'), '3435');
  assert.equal(first('Am'), '2212');
  assert.equal(first('Bm'), '4434');
  assert.equal(chordShapes('C7')[1].join(''), '2312'); // depois do 5355 do caderno
  assert.equal(chordShapes('E7')[1].join(''), '2100'); // depois do 2132 do caderno
});

test('desenho com nome errado no site não entra', () => {
  const has = (n, f) => chordShapes(n).some(x => x.join('') === f);
  assert.ok(!has('Em', '2000')); // é Em7
  assert.ok(!has('Am', '7555')); // é Am7
  assert.ok(!has('Bm', '4234')); // é Ré maior
  assert.ok(has('Em7', '2000'));
});

test('7+ e 7M usam os mesmos desenhos', () => {
  assert.deepEqual(chordShapes('F7+'), chordShapes('F7M'));
});

test('F6 e F7M do jeito do Cifra Club vêm primeiro', () => {
  assert.equal(chordShapes('F6')[0].join(''), '3210');
  assert.equal(chordShapes('F7+')[0].join(''), '3212');
});

// O primeiro desenho de cada acorde do caderno (tela Quadradinhos) é o do caderno.
test('acordes do caderno abrem com o desenho dos Quadradinhos', async () => {
  const { createRequire } = await import('node:module');
  const { desenhos } = createRequire(import.meta.url)('../js/quadradinhos/dados.js');
  for (const [nome, d] of Object.entries(desenhos)) {
    const f = [0, 0, 0, 0].map(() => d.pestana || 0);
    for (const [corda, casa] of d.dedos) f[corda - 1] = casa;
    assert.deepEqual(chordShapes(nome)[0], f, nome);
  }
});
