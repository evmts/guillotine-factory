# Chains

Specify chain IDs, override precedence and fork scheduling independently of opcode logic.

[Execution specs](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/fork.py)

## Tests first

Run identical bytecode under Ethereum and a Polygon-style chain spec. Check timestamp boundaries, changed code size, precompile removals and isolated host state.

## Implementation

Implement data-driven chain specs with explicit opt-in host extensions and pinned expected results for each selected chain.
