# Curves

Specify point and scalar encodings, group checks and gas by curve operation.

[alt_bn128](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/precompiled_contracts/alt_bn128.py) · [p256verify](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/precompiled_contracts/p256verify.py) · [test_ecpairing](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/byzantium/eip197_ec_pairing/test_ecpairing.py) · [test_bls12_g1add](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/prague/eip2537_bls_12_381_precompiles/test_bls12_g1add.py) · [test_eip_mainnet](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/osaka/eip7951_p256verify_precompiles/test_eip_mainnet.py)

## Tests first

Cover BN254 infinity, empty pairing and invalid coordinates. For the seven BLS operations compare official vectors, padded field widths, invalid subgroup cases where required and MSM discounts. Verify P256 success word versus empty invalid output before and after activation.

## Implementation

Adapt audited curve primitives behind the fork-indexed precompile interface.
