# Parallel

Define deterministic block execution in canonical transaction order.

[Execution specs](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/fork.py)

## Tests first

Exercise two writes to one slot, conflicting read-after-write, fee recipient contention, a speculative revert and different worker counts. Compare gas, roots and logs against serial.

## Implementation

Implement versioned reads, conflict validation, bounded re-execution and serial fallback. Publish receipts only after ordered validation.
