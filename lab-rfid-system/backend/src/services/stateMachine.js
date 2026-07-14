/**
 * NOVELTY 2 — Autonomous Equipment State Transition Management
 *
 * This is the single authority for equipment state changes.
 * Every issue/return/maintenance operation MUST go through here.
 * No controller is allowed to write equipment.status directly.
 *
 * Legal transitions:
 *   AVAILABLE   -> RESERVED           (on reservation)
 *   AVAILABLE   -> ISSUED             (on direct issue, no prior reservation)
 *   RESERVED    -> ISSUED             (on issue against a reservation)
 *   RESERVED    -> AVAILABLE          (on reservation cancel/expiry)
 *   ISSUED      -> OVERDUE            (automatic, due_date passed)
 *   ISSUED      -> AVAILABLE          (on verified return)
 *   OVERDUE     -> AVAILABLE          (on verified return)
 *   AVAILABLE   -> MAINTENANCE        (admin action)
 *   MAINTENANCE -> AVAILABLE          (admin action)
 *
 * Anything not in this table is rejected with a StateMachineError,
 * which is what lets the system reject:
 *   - issuing already-issued equipment
 *   - returning equipment that was never issued
 *   - duplicate return attempts
 */

class StateMachineError extends Error {
  constructor(message) {
    super(message);
    this.name = 'StateMachineError';
    this.statusCode = 409; // Conflict
  }
}

const TRANSITIONS = {
  AVAILABLE: {
    RESERVE: 'RESERVED',
    ISSUE: 'ISSUED',
    SEND_TO_MAINTENANCE: 'MAINTENANCE'
  },
  RESERVED: {
    ISSUE: 'ISSUED',
    CANCEL_RESERVATION: 'AVAILABLE'
  },
  ISSUED: {
    MARK_OVERDUE: 'OVERDUE',
    RETURN: 'AVAILABLE'
  },
  OVERDUE: {
    RETURN: 'AVAILABLE'
  },
  MAINTENANCE: {
    RESTORE: 'AVAILABLE'
  }
};

/**
 * Pure function: given a current status and an event, return the next
 * status, or throw if the transition is illegal. Does not touch the DB —
 * callers are responsible for persisting the result inside a transaction.
 */
function nextState(currentStatus, event) {
  const allowed = TRANSITIONS[currentStatus];
  if (!allowed || !allowed[event]) {
    throw new StateMachineError(
      `Illegal transition: cannot apply event "${event}" while equipment is in state "${currentStatus}".`
    );
  }
  return allowed[event];
}

module.exports = { nextState, StateMachineError, TRANSITIONS };
