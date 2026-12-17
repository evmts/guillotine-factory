# Proofs

Name the refinement relation for frame execution, memory lifetime and journal changes.

[Execution specs](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/interpreter.py)

## Tests first

Check a deliberately false lemma is rejected. Require executable specification comparison, zero admitted goals and a manifest binding source hashes to proof outputs.

## Implementation

Supply machine-checkable invariants and a proof driver for arithmetic, checkpoint rollback and dispatch equivalence. Report unsupported targets explicitly.
