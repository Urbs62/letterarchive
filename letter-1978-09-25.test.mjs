import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {readSource} from './archive-import.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
test('1978-09-25 preserves the original material, separate note and reviewed analysis', async () => {
  const folder = 'letters/1978/1978-09-25/';
  const {letters} = JSON.parse(await readFile('letters.json'));
  const entry = JSON.parse(JSON.stringify(await readSource(folder + 'letter.md')));
  assert.deepEqual(letters.filter(l => l.id === '1978-09-25'), [entry]);
  assert.deepEqual([entry.readerLayout, entry.writingType, entry.writtenDate], ['continuous', 'mixed', '1978-09-20']);
  const originals = [];
  for (const item of entry.items) {
    const source = item.image.replace('derived/', '').replace('.webp', '.jpg');
    originals.push(hash(await readFile(source)));
    if (item.type === 'page') {
      assert.equal(item.image, folder + 'derived/page-0' + item.page + '.webp');
      assert.equal((await readFile(item.image)).toString('ascii', 8, 12), 'WEBP');
    }
  }
  assert.deepEqual(originals, [
    "7ea45dd0ccdc82b537b067151e78195d63a494c1efd6763c55d4414e936cca7a",
    "3749aea54a011c9701e6e336e946c4cf0b79011f1c4e76d5b049bf97ad4140e5",
    "16e57705862ddce82be1475fb4736019c96254d8cbfaba341ef61f98c8926f52",
    "6076e90879c900fcb94da4c83e2e3a053ecdc55894a0fd51071a0242596df7b3",
    "92f1f9103e8f89bbe18835f998a16aaa49e2629d3d796204071765c92e4f7983",
    "b0da96acb1fe37b9d20d24ba745a3f9a04646349a1381693d4349590aa52cf30",
    "221fbd0a94023aec97e19c13001f0257f3d79e7f6f5038533c5cdf33b88bd04f",
    "7cc0974741f19991f94e4f98d6ed2836fa1dca52d46c27692517783413dd8c94",
    "81da90ec4956be328eb80b4acd9013f65652c81c5b481781f79741b930e65282"
  ]);
  assert.match(entry.items[1].transcription, /Dyster\? Vem\?/);
  assert.match(entry.items[6].transcription, /^SKICKAR MED[\s\S]*HAND\. US$/);
  const section = title => entry.sections.find(s => s.title === title).content;
  assert.equal(hash(JSON.stringify(entry.items.map(i => [i.transcription, i.description]))), '28cbf7a48898984340849c4cad4b89b5025d573485107d62fddd5b3794d7a064');
  assert.equal(hash(JSON.stringify([entry.summary, section('Personer')])), '424ea34e80a2791188f3c569098222cb32c8d8301ac0aeb1fd80b604449ac5a5');
  assert.equal(hash(section('Iakttagelser')), '4c53243726fbb73fd1ad8a80decbe185e3708372c6126d5491987fb0aa2c502e');
});
