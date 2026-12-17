# Storage

Describe persistent storage, refunds, fork-specific gas and access warmth. Transient storage has a separate owner.

[storage](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/instructions/storage.py) · [test_sstore_combinations](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/istanbul/eip2200_net_gas_metering/test_sstore_combinations.py) · [test_basic_tload](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/cancun/eip1153_tstore/test_basic_tload.py)

## Tests first

Enumerate 0→1→0, 1→0→1, dirty updates and no-op writes. Check the 2300-gas sentry, Berlin cold surcharge and London refund cap. TSTORE must fail under STATICCALL. TLOAD observes the delegate caller’s context, rolls back on revert and clears between transactions.

## Implementation

Implement SLOAD, SSTORE and access tracking. Expose journal hooks through contracts.
