# Transactions

Document typed envelope decoding, intrinsic gas, signature rules, effective gas price and settlement.

[transactions](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/transactions.py) · [fork](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/fork.py) · [test_acl](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/berlin/eip2930_access_list/test_acl.py) · [test_tx_type](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/london/eip1559_fee_market_change/test_tx_type.py) · [test_eip_mainnet](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/osaka/eip7825_transaction_gas_limit_cap/test_eip_mainnet.py)

## Tests first

Reject malformed RLP, wrong chain ID, nonce mismatch and fee cap below base fee. Charge duplicate access-list entries while warming once. Check calldata floor and Osaka gas cap at the limit and one above. Separate invalid transactions from valid executions that revert and still pay gas.

## Implementation

Validate before mutation and settle base burn, priority payment, refunds and receipts.
