import test from 'node:test';
import assert from 'node:assert/strict';
import { createRitualMachine, nextState, STATES } from '../src/ritual/state.js';

test('state list is the M1 ritual path', () => {
  assert.deepEqual(STATES, ['IDLE','QUESTION','SEALED','TEARING','OPENING','SHUFFLING','CUTTING','SPREADING','SELECTING','REVEALING','SPREAD','READING','COMPLETE']);
});

test('happy path reaches READING and COMPLETE', () => {
  const m = createRitualMachine('IDLE');
  for (const e of ['BEGIN_QUESTION','SEAL','START_TEAR','COMMIT','DECK_READY','SHUFFLE_DONE','CUT_DONE','SPREAD_READY','CARDS_SELECTED','ALL_REVEALED','ENTER_READING','COMPLETE']) {
    assert.equal(m.send(e).accepted, true, `${e} from ${m.state}`);
  }
  assert.equal(m.state, 'COMPLETE');
});

test('cancelled tear returns to SEALED; invalid events are rejected', () => {
  const m = createRitualMachine('SEALED');
  m.send('START_TEAR');
  assert.equal(m.send('CANCEL').to, 'SEALED');
  assert.equal(m.send('ALL_REVEALED').accepted, false);
  assert.equal(m.state, 'SEALED');
});

test('selection can be undone before reveal, returning to SELECTING', () => {
  const m = createRitualMachine('SELECTING');
  m.send('CARDS_SELECTED');
  assert.equal(m.state, 'REVEALING');
  assert.equal(m.send('UNDO_SELECTION').to, 'SELECTING');
});

test('reading can return to the spread or reset', () => {
  const m = createRitualMachine('READING');
  assert.equal(m.send('BACK_TO_SPREAD').to, 'SPREAD');
  assert.equal(m.send('RESET').to, 'IDLE');
});

test('no transition can skip multiple declared edges', () => {
  let s = 'SEALED'; s = nextState(s, 'START_TEAR'); assert.equal(s, 'TEARING');
  s = nextState(s, 'COMMIT'); assert.equal(s, 'OPENING');
  s = nextState(s, 'ALL_REVEALED'); assert.equal(s, 'OPENING');
});
