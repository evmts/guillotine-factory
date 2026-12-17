# Trace

Define original-PC observation before and after an opcode and on faults.

[Execution specs](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/interpreter.py)

## Tests first

Reconstruct a nested REVERT. Compare a byte loop and an optimized trace including gas and depth. Verify disabling tracing allocates nothing on the hot path.

## Implementation

Provide a streaming EIP-3155 sink with a bounded buffer and opt-in memory snapshots.
