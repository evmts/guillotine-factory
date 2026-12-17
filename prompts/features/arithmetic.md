# Arithmetic

Specify unsigned wrapping, signed division, exact modular intermediates and exponent gas.

[arithmetic](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/instructions/arithmetic.py) · [test_signextend](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/frontier/opcodes/test_signextend.py) · [test_exp](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/frontier/opcodes/test_exp.py)

## Tests first

Cover max+1, 0−1, division and modulo by zero, signed minimum divided by −1, SIGNEXTEND at 0 and 32. Compare ADDMOD and MULMOD with a wider integer oracle where the intermediate overflows 256 bits. Check EXP with exponent 0, 255 and 256 at gas boundaries.

## Implementation

Implement word arithmetic with a wide modular path and fork-priced exponentiation.
