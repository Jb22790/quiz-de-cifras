import { test } from 'node:test';
import assert from 'node:assert/strict';
import { songToText } from '../js/core/edit.js';
import { parseCifra } from '../js/core/parser.js';

const L = (lyric, chords) => ({ id: lyric, lyric, chords });
const song = { id: 's', title: 'Amor Calmo', stanzas: [
  { id: 'i', name: 'Intro', counts: false, lines: [L('', [{ name: 'Gm7', col: 0 }, { name: 'A7', col: 5 }])] },
  { id: 'a', name: 'Refrão', counts: true, lines: [L('Um amor calmo', [{ name: 'Gm7(9)', col: 10 }]), L('só letra', [])] },
  { id: 'b', name: '', counts: true, lines: [L('De brancos lençóis', [{ name: 'C7', col: 3 }])] },
] };

test('songToText: título, estrofes com nome entre colchetes, acordes em cima da letra', () => {
  assert.equal(songToText(song), [
    'Amor Calmo', '',
    '[Intro]', 'Gm7  A7', '',
    '[Refrão]', '          Gm7(9)', 'Um amor calmo', 'só letra', '',
    '   C7', 'De brancos lençóis',
  ].join('\n'));
});

test('songToText: o texto copiado pode ser colado de volta no app', () => {
  const back = parseCifra(songToText(song).split('\n').slice(2).join('\n'));
  assert.deepEqual(back.map(st => st.name), ['Intro', 'Refrão', '']);
  assert.deepEqual(back[1].lines[0].chords, [{ name: 'Gm7(9)', col: 10 }]);
});
