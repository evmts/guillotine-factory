# Guillotine · scheduled execution

Follow [Guillotine](https://github.com/evmts/guillotine/tree/bca6022b68430c50177df346286a5ad6cf8e9655/src). Decode once. Map original PC to entries, precompute PUSH values and collect JUMPDESTs while skipping immediates. Execute the schedule with direct lookups. Preserve original PC, fault order, remaining gas and one trace entry per opcode. No call-stack growth on loops.

In the complete build, add compact dispatch items, block gas and stack checks and a streaming fallback for failing blocks. Use guaranteed tail calls and register passing where supported, otherwise a trampoline. Respect separate fusion, native compilation and parallel execution choices.
