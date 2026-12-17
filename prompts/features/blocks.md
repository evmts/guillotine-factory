# Blocks

Specify block transition order, system calls, ordered trie roots, withdrawals and execution requests.

[blocks](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/blocks.py) · [fork](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/fork.py) · [requests](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/requests.py) · [test_withdrawals](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/shanghai/eip4895_withdrawals/test_withdrawals.py) · [test_multi_type_requests](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/prague/eip7685_general_purpose_el_requests/test_multi_type_requests.py) · [test_max_block_rlp_size](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/osaka/eip7934_block_rlp_limit/test_max_block_rlp_size.py)

## Tests first

Compare a known block’s state root, transaction root, receipt root and gas used. Exercise empty and mixed requests, beacon-root and historical-hash ring boundaries, withdrawals in gwei, invalid header fields and maximum encoded size. A rejected block must leave no state changes.

## Implementation

Build the sequential transition and canonical root encoders using the shared host interfaces.
