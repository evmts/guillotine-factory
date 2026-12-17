# Control

Map PC to valid legacy JUMPDEST bytes. Exclude immediates and inactive opcodes.

[control_flow](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/instructions/control_flow.py) · [test_dynamic_jump](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/frontier/opcodes/test_dynamic_jump.py)

## Tests first

A 0x5b inside PUSH data is never a target. Check jumps at byte zero and past code, a 256-bit oversized target and a zero-condition JUMPI to an invalid target. Verify PC, GAS and fall-through at the final instruction.

## Implementation

Scan once into a dense destination bitmap and provide checked branch handlers.
