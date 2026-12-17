# Stack

Describe stack direction, operand order, immediate padding and the 1024-word limit.

[stack](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/stack.py) · [test_push](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/frontier/opcodes/test_push.py) · [test_dup](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/frontier/opcodes/test_dup.py) · [test_swap](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/frontier/opcodes/test_swap.py)

## Tests first

Truncated PUSH2 0xab must produce 0xab00. DUP16 with 15 words and SWAP16 with 16 must underflow. At height 1024 a push must fail without touching adjacent memory. Check POP then PUSH succeeds and child frame stacks remain independent.

## Implementation

Use bounded stack slices and checked height arithmetic. Support a cached top word.
