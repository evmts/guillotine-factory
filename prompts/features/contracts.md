# Contracts

Freeze the shared module contract for the selected interpreter. Define Word, Address, Fork, Frame, Host, checked gas, memory, journal, opcode and precompile signatures. Specify mock ports, module paths and the EEST adapter.

[__init__](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/__init__.py) · [interpreter](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/interpreter.py) · [test_all_opcodes](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/frontier/opcodes/test_all_opcodes.py)

## Tests first

Test the contract in isolation with a fake host. Round-trip padded words and addresses, disambiguate exceptional halt from REVERT, and test allocation failure.

## Implementation

Define the shared types, conformance checks and host interfaces. Keep implementation modules out of the contract. Every other module compiles against this one.
