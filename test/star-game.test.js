import assert from 'node:assert/strict';
import test from 'node:test';
import { roundEndsOn, starGame } from '../star-game.js';

test('a round rolls over at 20:00 on Sunday in the household time zone', () => {
  const zone = 'Europe/Copenhagen';
  assert.equal(roundEndsOn(new Date('2026-07-12T17:59:59Z'), zone), '2026-07-12');
  assert.equal(roundEndsOn(new Date('2026-07-12T18:00:00Z'), zone), '2026-07-19');
});

test('the previous round keeps tied winners while the current scores reset', () => {
  const people = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const stars = [
    { person: 'a', round: '2026-07-12' },
    { person: 'b', round: '2026-07-12' }
  ];
  const game = starGame(people, stars, new Date('2026-07-12T18:00:00Z'), 'Europe/Copenhagen');

  assert.deepEqual(game.counts, { a: 0, b: 0, c: 0 });
  assert.deepEqual(game.previous, {
    round: '2026-07-12',
    score: 1,
    winners: ['a', 'b']
  });
});

test('a round without awards has no winners', () => {
  const game = starGame([{ id: 'a' }], [], new Date('2026-07-12T18:00:00Z'), 'UTC');
  assert.equal(game.previous.score, 0);
  assert.deepEqual(game.previous.winners, []);
});
