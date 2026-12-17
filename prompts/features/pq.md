# Pq

Constrain experimental proof and signature verification to a fork-gated host interface.

[Execution specs](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/precompiled_contracts/mapping.py)

## Tests first

Use standardized positive and negative verification vectors. Reject truncated encodings, unavailable backends and unexpected costs. Confirm disabled addresses are inert.

## Implementation

Bind published verification libraries through an audited interface. Keep all experimental hooks off the mainnet path.
