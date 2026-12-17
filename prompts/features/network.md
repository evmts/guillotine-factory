# Network

Separate transport, historical chain fork choice and the execution adapter.

[Execution specs](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/transactions.py)

## Tests first

Feed padded versioned envelopes with extra fields. Reject truncated lengths. Prove the same transaction without the transport produces the same receipt.

## Implementation

Provide a bounded compatibility decoder for the optional peer adapter. Never open a socket in VM tests.
