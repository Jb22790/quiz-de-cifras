import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simplifyChord, simplifySong, unsimplifySong, isSimplified } from '../js/core/simplify.js';
import { setChord } from '../js/core/edit.js';

const cases = [
  // baixo invertido cai
  ['Cm7(9)/Bb', 'Cm7'], ['D/F#', 'D'], ['G7/B', 'G7'], ['Am/G', 'Am'],
  // tensões caem, sétima fica
  ['Cm7(9)', 'Cm7'], ['G7(13)', 'G7'], ['G7(9)', 'G7'], ['C7/9', 'C7'], ['G13', 'G7'],
  ['A7(b13)', 'A7'], ['E7(b9)', 'E7'], ['E7(#9)', 'E7'], ['D7(#5)', 'D7'], ['B7(4)', 'B7'], ['G7sus4', 'G7'],
  ['Am7(11)', 'Am7'], ['Dm9', 'Dm'], ['C(9)', 'C'], ['Cadd9', 'C'], ['C9', 'C'], ['Csus4', 'C'], ['C4', 'C'],
  // sétima maior mantém a grafia
  ['F7+', 'F7+'], ['F7M(9)', 'F7M'], ['Cmaj7', 'C7M'], ['C7M/E', 'C7M'],
  // sexta fica (6/9 vira 6)
  ['Gm6', 'Gm6'], ['F6', 'F6'], ['C6/9', 'C6'], ['C6(9)', 'C6'],
  // maior/menor não troca, diminuto e meio-diminuto ficam
  ['Gm7', 'Gm7'], ['A7', 'A7'], ['Dm', 'Dm'], ['C#m7', 'C#m7'], ['Bbm', 'Bbm'],
  ['B°', 'B°'], ['C#º', 'C#º'], ['Bdim', 'B°'], ['G#°7', 'G#°'], ['Ebdim7/A', 'Eb°'],
  ['Bm7(b5)', 'Bm7(b5)'], ['Bm7b5', 'Bm7(b5)'], ['Bø', 'Bm7(b5)'], ['F#m7(b5)/E', 'F#m7(b5)'],
  ['C+', 'C+'], ['Caug', 'C+'], ['C+7', 'C7'],
  ['N.C.', 'N.C.'],
];

for (const [input, out] of cases) {
  test(`simplifica ${input} -> ${out}`, () => assert.equal(simplifyChord(input), out));
}

test('simplifySong troca só o nome e lista as mudanças', () => {
  const song = {
    id: 's', title: 't', stanzas: [{ id: 'a', name: '', counts: true, lines: [
      { id: 'l1', lyric: 'Um amor calmo', chords: [{ name: 'Gm7(9)', col: 10 }, { name: 'Gm6', col: 17 }] },
      { id: 'l2', lyric: 'É disso', chords: [{ name: 'A7(b13)', col: 0 }, { name: 'Gm7(9)', col: 5 }] },
    ] }],
  };
  const { song: out, changes } = simplifySong(song);
  assert.deepEqual(out.stanzas[0].lines.map(l => l.chords.map(c => c.name)), [['Gm7', 'Gm6'], ['A7', 'Gm7']]);
  assert.equal(out.stanzas[0].lines[0].chords[0].col, 10);
  assert.deepEqual(changes, [['Gm7(9)', 'Gm7'], ['A7(b13)', 'A7']]);
  assert.equal(song.stanzas[0].lines[0].chords[0].name, 'Gm7(9)'); // original intacto
});

const mk = () => ({
  id: 's', title: 't', stanzas: [{ id: 'a', name: '', counts: true, lines: [
    { id: 'l1', lyric: 'x', chords: [{ name: 'Gm7(9)', col: 0 }, { name: 'Gm6', col: 5 }, { name: 'A7(b13)/G', col: 9 }] },
  ] }],
});

test('des-simplificar volta os acordes originais', () => {
  const orig = mk();
  assert.equal(isSimplified(orig), false);
  const { song: simp } = simplifySong(orig);
  assert.equal(isSimplified(simp), true);
  const back = unsimplifySong(simp);
  assert.deepEqual(back, orig);
  assert.equal(isSimplified(back), false);
});

test('acorde editado à mão depois de simplificar não volta', () => {
  const { song: simp } = simplifySong(mk());
  const edited = setChord(simp, { s: 0, l: 0 }, 0, 'Bb7M');
  const back = unsimplifySong(edited);
  assert.deepEqual(back.stanzas[0].lines[0].chords.map(c => c.name), ['Bb7M', 'Gm6', 'A7(b13)/G']);
});
