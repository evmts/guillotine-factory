# Jit

Define tier promotion and demotion based on measured work, code identity, fork and optimization settings.

[Execution specs](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/interpreter.py)

## Tests first

Exercise a cold call, a hot loop, stale compilation after reconfiguration, eviction while executing and deterministic fallback. Compare operation traces and bound the code cache.

## Implementation

Separate baseline, scheduled execution and optional native compilation. Enforce W^X and use the portable backend where native code generation is unavailable.
