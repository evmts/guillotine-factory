# Bits

Specify signed comparisons, BYTE indexing and saturated shifts.

[bitwise](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/instructions/bitwise.py) · [comparison](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/instructions/comparison.py) · [test_all_opcodes](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/frontier/opcodes/test_all_opcodes.py)

## Tests first

Distinguish SLT from LT on all-ones versus 1. Check byte indices 0, 31 and 32. For shifts 0, 255, 256 and max word compare SHL, SHR and SAR, including negative sign fill. Verify CLZ and its fork guard against Osaka vectors.

## Implementation

Implement bitwise and comparison handlers with explicit oversized-shift behavior.
