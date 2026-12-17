# Dispatch

Define a common dispatch port. Keep the original byte PC available in every mode.

[interpreter](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/interpreter.py) · [test_all_opcodes](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/frontier/opcodes/test_all_opcodes.py) · [test_dynamic_jump](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/frontier/opcodes/test_dynamic_jump.py)

## Tests first

Execute valid and invalid jumps, truncated immediates and exceptional halts in two modes. Stop on the first divergence in stack, gas, original PC or output. Count retired instructions by original opcode.

## Implementation

Use the selected dispatch strategy. Preserve exact fault order, call depth and fork-specific gas.
