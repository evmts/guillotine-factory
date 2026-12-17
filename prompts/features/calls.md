# Calls

Define CALL, CALLCODE, DELEGATECALL and STATICCALL context inheritance and return-data rules.

[system](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/instructions/system.py) · [test_call_and_callcode_gas_calculation](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/frontier/opcodes/test_call_and_callcode_gas_calculation.py) · [test_call](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/byzantium/eip211_return_data/test_call.py) · [test_staticcall](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/byzantium/eip214_staticcall/test_staticcall.py)

## Tests first

Assert caller, address, value and storage owner for each variant. Check the 63/64 limit, value stipend, insufficient balance and depth limit. REVERT returns bytes and unused gas, while exceptional halt consumes child gas. Reject return-data overrun even if memory is large enough.

## Implementation

Build nested frames with pooled buffers and merge only successful state changes.
