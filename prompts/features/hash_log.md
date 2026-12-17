# Hash Log

Specify Keccak-256, LOG0–LOG4, topic ordering and bloom accumulation.

[keccak](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/instructions/keccak.py) · [log](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/instructions/log.py) · [bloom](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/bloom.py) · [test_log](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/frontier/opcodes/test_log.py)

## Tests first

Check Keccak of empty bytes against the Ethereum empty hash and distinguish SHA3 padding. Emit 0 and 4 topics with 33 data bytes, verify order, exact gas and bloom bits. Static LOG must fail. A reverting child must leave no logs.

## Implementation

Hash memory slices, append journaled logs and build receipt blooms.
