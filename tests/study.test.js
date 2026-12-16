import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeStudy, studyChords } from '../js/core/study.js';

const CIFRA = `[Intro] Gm7(9)  C7(9)

[Primeira Parte]
Gm7(9)          C7/9
   Um amor calmo assim
F7M         D7(b13)
   É disso que eu preciso

[Refrão]
Gm7    C7
   Laiá laiá  (2x)`;

test('makeStudy simplifica e não duplica o refrão', () => {
  const st = makeStudy(CIFRA);
  assert.deepEqual(st.stanzas.map(s => s.name), ['Intro', 'Primeira Parte', 'Refrão']);
  assert.equal(st.stanzas[2].repeat, 2);
  assert.equal(st.stanzas[1].repeat, undefined);
  assert.deepEqual(st.stanzas[1].lines.map(l => l.chords.map(c => c.name)), [['Gm7', 'C7'], ['F7M', 'D7']]);
  assert.equal(st.stanzas[1].lines[0].chords[0].orig, 'Gm7(9)');
});

test('studyChords lista cada acorde uma vez, na ordem', () => {
  assert.deepEqual(studyChords(makeStudy(CIFRA)), ['Gm7', 'C7', 'F7M', 'D7']);
  assert.deepEqual(studyChords(null), []);
});

test('makeStudy sem acordes devolve null', () => assert.equal(makeStudy('só letra aqui'), null));
