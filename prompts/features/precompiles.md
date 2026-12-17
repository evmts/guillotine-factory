# Precompiles

List legacy precompile addresses, input padding, exact prices and Osaka MODEXP bounds.

[mapping](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/precompiled_contracts/mapping.py) · [test_blake2](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/istanbul/eip152_blake2/test_blake2.py) · [test_eip_mainnet](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/osaka/eip7823_modexp_upper_bounds/test_eip_mainnet.py) · [test_eip_mainnet](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/osaka/eip7883_modexp_gas_increase/test_eip_mainnet.py)

## Tests first

Test identity lengths 0/32/33, SHA-256 and RIPEMD-160 padding, valid and invalid ECRECOVER, BLAKE2f final flags, zero modulus and MODEXP lengths 1024/1025. Compare gas schedules before and after Osaka and fail one gas below each price.

## Implementation

Dispatch basic precompiles with bounded decoding before expensive arithmetic.
