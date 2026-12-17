# Memory

Derive word rounding, quadratic expansion and overlapping copy semantics.

[memory](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/memory.py) · [gas](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/gas.py) · [test_mcopy](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/cancun/eip5656_mcopy/test_mcopy.py)

## Tests first

Check lengths 0, 1, 31, 32, 33 and the first quadratic increment at 23 words. Copy both overlap directions like memmove. Zero length with maximal offsets must not expand memory. Compare exact gas with one less and reject wraparound before allocating.

## Implementation

Use zero-filled pages, checked end offsets and incremental expansion charging.
