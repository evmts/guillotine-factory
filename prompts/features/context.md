# Context

Separate transaction, message and block contexts. Define copy padding and historical hash access.

[environment](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/instructions/environment.py) · [block](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/instructions/block.py) · [test_blockhash](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/frontier/opcodes/test_blockhash.py) · [test_calldatacopy](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/frontier/opcodes/test_calldatacopy.py)

## Tests first

Check BLOCKHASH for current, previous, 256 and 257 blocks ago. Copy across calldata end and load from an oversized offset, expecting zero padding. Distinguish EXTCODEHASH for absent versus existing empty accounts. Exercise CHAINID and the DIFFICULTY to PREVRANDAO transition.

## Implementation

Expose environment opcodes through the read-only Host and frame views.
