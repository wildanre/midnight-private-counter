import { describe, it, expect } from 'vitest';
import {
  type CircuitContext,
  type WitnessContext,
  createConstructorContext,
  createCircuitContext,
  sampleContractAddress,
} from '@midnight-ntwrk/compact-runtime';
import { Contract, type Ledger, ledger } from '../managed/contract/index.js';

// The private state fed to the witnesses. In a real dApp this would live only
// in the caller's local wallet/state — never on-chain.
type PrivateState = { readonly code: bigint; readonly amount: bigint };

const witnesses = {
  accessCode: ({ privateState }: WitnessContext<Ledger, PrivateState>): [PrivateState, bigint] => [
    privateState,
    privateState.code,
  ],
  secretAmount: ({ privateState }: WitnessContext<Ledger, PrivateState>): [PrivateState, bigint] => [
    privateState,
    privateState.amount,
  ],
};

// A minimal off-chain simulator: builds the contract's initial state, then runs
// the `increment` circuit against it exactly like the runtime would — but
// without the proof server (deterministic transcript, no real ZK proof).
class CounterSimulator {
  readonly contract: Contract<PrivateState>;
  context: CircuitContext<PrivateState>;

  constructor(privateState: PrivateState) {
    this.contract = new Contract<PrivateState>(witnesses);
    const { currentContractState, currentPrivateState } = this.contract.initialState(
      createConstructorContext(privateState, '0'.repeat(64)),
    );
    this.context = createCircuitContext(
      sampleContractAddress(),
      '0'.repeat(64),
      currentContractState,
      currentPrivateState,
    );
  }

  getLedger(): Ledger {
    return ledger(this.context.currentQueryContext.state);
  }

  increment(): Ledger {
    this.context = this.contract.impureCircuits.increment(this.context).context;
    return this.getLedger();
  }
}

const CORRECT_CODE = 42n;

describe('Private Access Counter', () => {
  it('circuit logic: increments round and discloses the amount when the code is correct', () => {
    const sim = new CounterSimulator({ code: CORRECT_CODE, amount: 7n });

    expect(sim.getLedger().round).toBe(0n);
    expect(sim.getLedger().lastAmount).toBe(0n);

    const after = sim.increment();
    expect(after.round).toBe(1n);
    expect(after.lastAmount).toBe(7n); // secretAmount was deliberately disclosed
  });

  it('state transitions: multiple increments advance round and overwrite lastAmount', () => {
    const sim = new CounterSimulator({ code: CORRECT_CODE, amount: 3n });
    sim.increment();
    const after = sim.increment();
    expect(after.round).toBe(2n);
    expect(after.lastAmount).toBe(3n);
  });

  it('rejects the call when the private access code is wrong (proof constraint fails)', () => {
    const sim = new CounterSimulator({ code: 99n, amount: 7n });
    expect(() => sim.increment()).toThrow(/invalid access code/);
  });

  it('privacy: the private access code is never exposed in public ledger state', () => {
    const sim = new CounterSimulator({ code: CORRECT_CODE, amount: 7n });
    const l = sim.increment();

    // Public ledger exposes ONLY round and lastAmount — nothing else.
    expect(Object.keys(l).sort()).toEqual(['lastAmount', 'round']);
    // The secret gate value (42) must not have leaked into any public field.
    expect(Object.values(l)).not.toContain(CORRECT_CODE);
  });
});
