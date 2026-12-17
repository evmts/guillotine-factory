# Integration

Define the VM entrypoint, test runner, fixture adapter and deterministic error report.

[interpreter](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/interpreter.py) · [fork](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/fork.py) · [test_all_opcodes](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/frontier/opcodes/test_all_opcodes.py) · [test_count_leading_zeros](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/osaka/eip7939_count_leading_zeros/test_count_leading_zeros.py)

## Tests first

Start from empty state and deploy a contract that stores, calls, logs and reverts. Compare receipt, gas, return bytes and state root against official EEST outputs. Run Frontier through Osaka state fixtures in the selected execution modes. Missing fixtures, skipped supported forks or mismatches must fail.

## Implementation

Wire handlers and host services into the public VM. Expose reference and optimized modes and a fixture-driven conformance runner.
