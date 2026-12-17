# Delegation

Define authorization processing order, delegation indicators and execution contexts.

[eoa_delegation](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/eoa_delegation.py) · [test_calls](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/prague/eip7702_set_code_tx/test_calls.py)

## Tests first

Exercise empty lists, chain ID zero, mismatched nonce, repeated authority, clearing and invalid signatures. Confirm nonce progression, one-hop code lookup, authority-owned storage, cold target gas and authorization persistence after the outer call reverts.

## Implementation

Process authorizations before frame entry and resolve delegated code once per call.
