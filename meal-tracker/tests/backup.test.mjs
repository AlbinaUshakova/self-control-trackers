import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBackup, parseBackup, mergeMeals, createMealCSV, MAX_BACKUP_BYTES } from '../src/lib/backup.ts';

const meal = { id: 'meal-1', ts: 1796688000000, note: 'Овсянка; чай "зелёный"\nи яблоко', isSnack: false };
const goals = { mealsPerDay: 3, maxSnacksPerDay: null };
const fixture = () => JSON.parse(createBackup([meal], goals));

test('backup round trip keeps Unicode, timestamps, snack flags and disabled goals', () => {
  const result = parseBackup(createBackup([meal, { ...meal, id: 'snack-1', isSnack: true }], goals));
  assert.deepEqual(result.meals, [meal, { ...meal, id: 'snack-1', isSnack: true }]);
  assert.deepEqual(result.goals, goals);
});
test('empty backup can transfer goals without meals', () => {
  assert.deepEqual(parseBackup(createBackup([], { mealsPerDay: null, maxSnacksPerDay: 0 })).meals, []);
});
test('invalid JSON, wrong app and unsupported schema are rejected', () => {
  for (const text of ['{', 'null', '{}', JSON.stringify({ ...fixture(), app: 'Other' }), JSON.stringify({ ...fixture(), schemaVersion: 2 })]) assert.throws(() => parseBackup(text));
});
test('duplicate IDs cannot overwrite records within a backup', () => {
  assert.throws(() => parseBackup(JSON.stringify({ ...fixture(), meals: [meal, meal] })));
});
test('invalid meal fields and out-of-range dates are rejected', () => {
  for (const change of [{ id: '' }, { ts: 0 }, { ts: 9e20 }, { ts: 'now' }, { note: null }, { isSnack: 1 }]) {
    assert.throws(() => parseBackup(JSON.stringify({ ...fixture(), meals: [{ ...meal, ...change }] })));
  }
});
test('invalid and missing goals are rejected', () => {
  for (const value of [-1, 13, 2.5, '3', undefined]) assert.throws(() => parseBackup(JSON.stringify({ ...fixture(), goals: { ...goals, mealsPerDay: value } })));
});
test('oversized backup counts UTF-8 bytes, not only characters', () => {
  assert.throws(() => parseBackup('я'.repeat(MAX_BACKUP_BYTES / 2 + 1)));
});
test('unknown meal fields are dropped rather than imported into state', () => {
  const result = parseBackup(JSON.stringify({ ...fixture(), meals: [{ ...meal, extra: 'ignored' }] }));
  assert.deepEqual(result.meals, [meal]);
});
test('merging retains current edits on conflicts and orders by time', () => {
  const current = { ...meal, note: 'Current edit', ts: meal.ts + 1 };
  const incoming = { ...meal, id: 'meal-2', ts: meal.ts - 1 };
  assert.deepEqual(mergeMeals([current], [meal, incoming]), [incoming, current]);
  assert.deepEqual(mergeMeals([current], [current]), [current]);
});
test('CSV preserves quotes, semicolons, multiline notes and UTF-8 BOM', () => {
  const csv = createMealCSV([meal], 'ru');
  assert.ok(csv.startsWith('\uFEFF"day_key";"date";"time";"type";"note"\r\n'));
  assert.ok(csv.endsWith('"Овсянка; чай ""зелёный""\nи яблоко"'));
});
test('CSV neutralizes spreadsheet formula prefixes', () => {
  for (const note of ['=1+1', '+SUM(A1)', '-1+1', '@SUM(A1)', '\t=1', '\r=1']) {
    assert.ok(createMealCSV([{ ...meal, note }], 'en').endsWith(`"'${note}"`));
  }
});
