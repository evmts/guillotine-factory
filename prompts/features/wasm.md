# Wasm

Define a linear-memory boundary and exported handles for sandboxed calls.

[Execution specs](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/interpreter.py)

## Tests first

Compare host and WASM execution for identical calldata. Reject overlapping outputs, stale handles and out-of-bounds pointers. Measure module size and peak pages.

## Implementation

Use the target toolchain's WebAssembly output and an explicit allocation/free ABI. Never borrow pointers across memory growth.
