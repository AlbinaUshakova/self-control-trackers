import test from 'node:test';
import assert from 'node:assert/strict';
import { startMealDictation } from '../src/lib/meal-dictation.ts';

function setup(text = '', lang = 'ru-RU') {
  let engine;
  const updates = [];
  const errors = [];
  let ended = 0;
  class Recognition {
    stops = 0;
    aborts = 0;
    constructor() { engine = this; }
    start() { this.started = true; }
    stop() { this.stops++; }
    abort() { this.aborts++; }
  }
  const session = startMealDictation(Recognition, {
    lang, text,
    onText: (value) => updates.push(value),
    onError: (error) => errors.push(error),
    onEnd: () => ended++
  });
  const result = (...segments) => engine.onresult?.({ results: segments.map((transcript) => [{ transcript }]) });
  return { engine, session, updates, errors, result, ended: () => ended };
}

test('configures a single utterance in the selected language', () => {
  const f = setup('', 'en-US');
  assert.equal(f.engine.started, true);
  assert.equal(f.engine.lang, 'en-US');
  assert.equal(f.engine.continuous, false);
  assert.equal(f.engine.interimResults, true);
  f.session.cancel();
});

test('revises interim words without duplication and keeps the typed prefix', () => {
  const f = setup('Завтрак: ');
  f.result('овся');
  f.result('овсянка');
  f.result('овсянка', 'и кофе');
  assert.deepEqual(f.updates, ['Завтрак: овся', 'Завтрак: овсянка', 'Завтрак: овсянка и кофе']);
  f.engine.onend();
  assert.equal(f.ended(), 1);
  assert.deepEqual(f.errors, []);
});

test('stop still accepts the final transcript before the engine ends', () => {
  const f = setup();
  f.result('йог');
  f.session.stop();
  f.session.stop();
  assert.equal(f.engine.stops, 1);
  f.result('йогурт и яблоко');
  f.engine.onend();
  assert.equal(f.updates.at(-1), 'йогурт и яблоко');
  assert.equal(f.ended(), 1);
});

test('cancellation prevents late results from overwriting a manual edit', () => {
  const f = setup('кофе');
  const lateResult = f.engine.onresult;
  f.session.cancel();
  lateResult({ results: [[{ transcript: 'пирог' }]] });
  assert.deepEqual(f.updates, []);
  assert.equal(f.engine.aborts, 1);
  assert.equal(f.ended(), 0);
});

test('permission failure ends the session once and releases the engine', () => {
  const f = setup();
  const lateEnd = f.engine.onend;
  f.engine.onerror({ error: 'not-allowed' });
  lateEnd();
  assert.deepEqual(f.errors, ['not-allowed']);
  assert.equal(f.ended(), 1);
  assert.equal(f.engine.aborts, 1);
});

test('ending without speech preserves the draft and reports silence', () => {
  const f = setup('кофе');
  f.engine.onend();
  assert.deepEqual(f.updates, []);
  assert.deepEqual(f.errors, ['no-speech']);
  assert.equal(f.ended(), 1);
});

test('browser cancellation does not show an error', () => {
  const f = setup();
  f.engine.onerror({ error: 'aborted' });
  assert.deepEqual(f.errors, []);
  assert.equal(f.ended(), 1);
});

test('stop watchdog releases a stalled browser session', (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const f = setup();
  f.session.stop();
  context.mock.timers.tick(3000);
  assert.equal(f.ended(), 1);
  assert.equal(f.engine.aborts, 1);
  assert.equal(f.engine.onresult, null);
});

test('a failed start leaves no active callbacks or session timer', () => {
  let engine;
  class BrokenRecognition {
    constructor() { engine = this; }
    start() { throw new Error('not supported'); }
    abort() { this.aborted = true; }
  }
  assert.throws(() => startMealDictation(BrokenRecognition, {
    lang: 'ru-RU', text: '', onText() {}, onError() {}, onEnd() {}
  }), /not supported/);
  assert.equal(engine.onresult, null);
  assert.equal(engine.aborted, true);
});
