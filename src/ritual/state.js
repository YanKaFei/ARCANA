/**
 * ARCANA ritual state machine — pure, serialisable, independent of rendering.
 * Animation subscribes; it never owns business state.
 */
export const STATES = Object.freeze([
  'IDLE', 'QUESTION', 'SEALED', 'TEARING', 'OPENING',
  'SHUFFLING', 'CUTTING', 'SPREADING', 'SELECTING', 'REVEALING',
  'SPREAD', 'READING', 'COMPLETE'
]);

const TABLE = Object.freeze({
  IDLE:      { BEGIN_QUESTION: 'QUESTION' },
  QUESTION:  { SEAL: 'SEALED', BACK: 'IDLE' },
  SEALED:    { START_TEAR: 'TEARING', OPEN: 'OPENING', RESET: 'IDLE' },
  TEARING:   { COMMIT: 'OPENING', CANCEL: 'SEALED', RESET: 'IDLE' },
  OPENING:   { DECK_READY: 'SHUFFLING', RESET: 'IDLE' },
  SHUFFLING: { SHUFFLE_DONE: 'CUTTING', RESET: 'IDLE' },
  CUTTING:   { CUT_DONE: 'SPREADING', RESET: 'IDLE' },
  SPREADING: { SPREAD_READY: 'SELECTING', RESET: 'IDLE' },
  SELECTING: { CARDS_SELECTED: 'REVEALING', RESET: 'IDLE' },
  REVEALING: { ALL_REVEALED: 'SPREAD', UNDO_SELECTION: 'SELECTING', RESET: 'IDLE' },
  SPREAD:    { ENTER_READING: 'READING', BACK_TO_REVEAL: 'REVEALING', RESET: 'IDLE' },
  READING:   { COMPLETE: 'COMPLETE', BACK_TO_SPREAD: 'SPREAD', RESET: 'IDLE' },
  COMPLETE:  { RESET: 'IDLE', BEGIN_QUESTION: 'QUESTION' }
});

export function nextState(state, event) {
  return TABLE[state]?.[event] ?? state;
}
export function canTransition(state, event) {
  return Boolean(TABLE[state]?.[event]);
}
export function createRitualMachine(initial = 'IDLE') {
  let state = initial;
  const history = [{ state, event: null, at: Date.now() }];
  const listeners = new Set();
  return {
    get state() { return state; },
    get history() { return history.slice(); },
    can(event) { return canTransition(state, event); },
    send(event, detail = {}) {
      const from = state;
      const to = nextState(state, event);
      if (to === from) return { accepted: false, from, to, event };
      state = to;
      const record = { state, event, from, detail, at: Date.now() };
      history.push(record);
      for (const fn of listeners) fn(record);
      return { accepted: true, from, to, ...record };
    },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    reset() {
      const from = state;
      state = 'IDLE';
      history.length = 0;
      history.push({ state, event: 'RESET', from, at: Date.now() });
      for (const fn of listeners) fn({ state, event: 'RESET', from, at: Date.now() });
    }
  };
}
