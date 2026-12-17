# Forks

Tabulate opcode availability, chain rules and activation boundaries by fork.

[fork](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/fork.py) · [test_push0](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/shanghai/eip3855_push0/test_push0.py) · [test_count_leading_zeros](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/osaka/eip7939_count_leading_zeros/test_count_leading_zeros.py)

## Tests first

Run the same PUSH0 bytecode before and after Shanghai. Expect invalid then zero for two gas. Check CLZ before Osaka and at activation for 0, 1 and the top bit, expecting 256, 255 and 0. Test exact boundaries on both block-number and timestamp schedules.

## Implementation

Generate immutable per-fork opcode and gas descriptors at comptime.
