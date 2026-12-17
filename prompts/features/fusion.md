# Fusion

Specify fusion eligibility and source maps.

[Execution specs](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/interpreter.py)

## Tests first

Compare PUSH+ADD, DUP+MSTORE and ISZERO+PUSH+JUMPI against primitive execution. Force insufficient gas on the second instruction and break fusion at JUMPDEST.

## Implementation

Fuse only proven straight-line regions. Preserve trace and refund observability. Always expose a no-fusion mode.
