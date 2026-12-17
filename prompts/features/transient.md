# Transient

Define transaction-local storage and ownership under DELEGATECALL.

[Execution specs](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/instructions/storage.py)

## Tests first

Read a missing key, store and retrieve 42. Check 99 vs 100 gas, STATICCALL failure, child revert, sibling visibility and transaction reset.

## Implementation

Implement TLOAD and TSTORE through journal checkpoints. Use the execution address for key ownership.
