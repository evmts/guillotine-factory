# Rollups

Define OP Stack, Base and Arbitrum host hooks isolated from mainnet.

[Execution specs](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/fork.py)

## Tests first

Replay pinned deposit, L1 fee and system-contract fixtures. Verify reverting messages restore state and no extension activates on Ethereum.

## Implementation

Dispatch through chain-specific stateful precompiles and transaction hooks. Require a fork-specific oracle before enabling any profile.
