import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBackup, parseBackup, persistRestoredCollection, STORAGE_KEY, MAX_BACKUP_BYTES } from '../lib/collection-backup.ts';
const collection = {
  first: { status: 'Want to learn', rating: 1, notes: 'Sailor step → kick ball change\nSecond line: café 👢' },
  second: { status: 'Learning', rating: 5, notes: '' },
  third: { status: 'I know it' },
};
const ids = Object.keys(collection);
const backup = () => JSON.parse(createBackup(collection));
function invalid(change) { const data = backup(); change(data); assert.throws(() => parseBackup(JSON.stringify(data), ids)); assert.deepEqual(collection.first.notes, 'Sailor step → kick ball change\nSecond line: café 👢'); }
test('round trip preserves every status, rating, optional field and multiline Unicode notes', () => {
  assert.deepEqual(parseBackup(createBackup(collection), ids), collection);
});
test('empty collection is valid (UI must still confirm before replacing)', () => assert.deepEqual(parseBackup(createBackup({}), ids), {}));
test('rejects malformed JSON, wrong files, unsupported versions and damaged envelopes', () => {
  for (const text of ['{', 'null', '[]', '{}', JSON.stringify(collection)]) assert.throws(() => parseBackup(text, ids));
  invalid(d => { d.version = 2; }); invalid(d => { d.exportedAt = 'bad'; }); invalid(d => { d.collection = []; });
});
test('rejects invalid status, ratings, notes, unsupported fields and missing dances without partial results', () => {
  invalid(d => { d.collection.second.status = 'Almost'; });
  for (const rating of [0, 6, 1.5, '3', null]) invalid(d => { d.collection.second.rating = rating; });
  for (const notes of [null, 42, 'a'.repeat(2001)]) invalid(d => { d.collection.second.notes = notes; });
  invalid(d => { d.collection.second.extra = true; });
  invalid(d => { d.collection.unknown = {status:'Learning'}; });
  invalid(d => { d.collection = JSON.parse('{"__proto__":{"status":"Learning"}}'); });
});
test('accepts exact note limit and rejects oversized files including UTF-8 content', () => {
  const d=backup(); d.collection.first.notes='a'.repeat(2000); assert.equal(parseBackup(JSON.stringify(d),ids).first.notes.length,2000);
  assert.throws(() => parseBackup(' '.repeat(MAX_BACKUP_BYTES + 1),ids), /too large/);
  assert.throws(() => parseBackup('👢'.repeat(MAX_BACKUP_BYTES / 3),ids), /too large/);
});
test('restoring overwrites only the collection key; storage failures propagate before state updates', () => {
  const map = new Map([['unrelated','keep'], [STORAGE_KEY,'old']]);
  persistRestoredCollection({setItem:(key,value)=>map.set(key,value)},collection);
  assert.deepEqual(JSON.parse(map.get(STORAGE_KEY)),collection); assert.equal(map.get('unrelated'),'keep');
  assert.throws(() => persistRestoredCollection({setItem(){throw new Error('full');}}, collection), /full/);
});
