# Creation

Specify CREATE and CREATE2 addresses, collisions, code deposit, and fork-dependent SELFDESTRUCT.

[system](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/instructions/system.py) · [test_initcode](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/shanghai/eip3860_initcode/test_initcode.py) · [test_collision_selfdestruct](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/cancun/eip6780_selfdestruct/test_collision_selfdestruct.py)

## Tests first

Check the CREATE2 zero-salt example, collisions and creator nonce on failed initialization. Cover 24576/24577 runtime bytes, 49152/49153 init bytes and forbidden 0xef. After Cancun compare prior accounts with same-transaction creations, including beneficiary balance and self-transfer.

## Implementation

Integrate creation, code validation and deferred deletion with host journal checkpoints.
