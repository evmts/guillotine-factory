# Mini · direct bytecode interpreter

Follow [Guillotine Mini](https://github.com/evmts/guillotine-mini/tree/c2fed4b3061f6626e73ac26eeedcaf2fba8b286f/src). Optimize for legibility and a small, portable embed. Execute the original byte stream one opcode at a time with an explicit PC. Precompute only legal jump destinations. No instruction cache, JIT or fused execution. Fetch immediate bytes only for executed PUSH instructions. Make the hot loop easy to single-step.

Check short code, unreachable malformed bytes and thousands of loop iterations without host stack growth. Compare a deterministic pre-op trace against the scheduled backend.
