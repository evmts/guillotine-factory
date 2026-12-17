# Devtools

Describe the instruction debugger, breakpoints, snapshots and gas profile.

[Execution specs](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/interpreter.py)

## Tests first

Rewind across child revert, resume from the checkpoint and compare terminal trace. Charge gas to original PCs and avoid double-counting children.

## Implementation

Add bounded snapshot replay and deterministic flamegraph export. Allow the entire observer to be compiled out.
