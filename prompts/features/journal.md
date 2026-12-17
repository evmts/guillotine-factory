# Journal

Describe nested account snapshots, touched and warm sets, refunds, deletion and transaction finalization.

[state_tracker](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/state_tracker.py) · [interpreter](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/interpreter.py) · [test_call](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/berlin/eip2929_gas_cost_increases/test_call.py)

## Tests first

Commit a child, then revert its parent and compare all account fields, logs and refunds to the starting state. A cold read followed by a warm read must charge different amounts. Revert an inner first touch without losing a parent touch. Check empty-account clearing across fork boundaries.

## Implementation

Use an undo log with constant-time snapshot markers and scoped warm-set rollback.
