# Abi

Specify ownership of an embeddable ABI and EVMC 12 bridge.

[Execution specs](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/__init__.py)

## Tests first

Host callback reentry, cold access flags, null pointers with zero sizes, return buffer lifetime, ABI mismatch and double release must be covered.

## Implementation

Build host adapters with explicit release, status and revision conversions. Expose memory and stack limits to bindings.
