---
name: guillotine-factory
description: Build, customize and test a Guillotine or Guillotine Mini EVM interpreter with Smithers. Use for language ports, bytecode kernels, fork or EIP experiments, dispatch and memory choices, feature prompts, generation records, and execution fixture CI in this repository.
---

# Build an interpreter

Work from the repository root. Read [the build guide](../../../docs/build.md) for flags, generation packets, safety and complete-profile fixtures. Inspect Git status first and preserve existing work. Treat prompts, adapters, generated files and CLI authors as code requiring review. Use an isolated runner without secrets or network access for untrusted output.

1. Check Node 24, Bun 1.4.5 and Python 3.9+. Run `bun install --frozen-lockfile --ignore-scripts` and `bun run compile`. Use a trusted checkout. No inference service is required for recorded variants.
2. Start from [mini](../../../products/mini.json) for the portable single-frame subset. Select architecture, language, fork, optional choices and EIP overrides independently. Use [Guillotine](../../../products/guillotine.json) or [Mini full](../../../products/mini-full.json) only for a request for the complete architecture. Explain scope and missing records before starting expensive generation. Keep a custom product in a new JSON file. Avoid modifying published records.
3. Read the relevant Markdown under prompts. Run `node factory.mjs plan --product FILE`. An EIP change belongs in the rule table or its owning module. A new design decision belongs under prompts/decisions/LANE. Keep tests independent of implementation. For a new language add a Markdown adapter with the four command arrays and explain toolchain requirements.
4. When all outputs are ready, run `node factory.mjs ci --product FILE`. To author misses yourself follow the packet loop in the guide. Read the packet's system and prompt, inspect its exact test and contract inputs, then write one raw file per step key. Never substitute an existing client, hardcode expected answers or modify recorded blobs. Review fresh code before executing. Do not use paid services, upload records or publish without authorization.
5. Exercise a bytecode example the user cares about. Show the output and at least one meaningful edge case. Run `bun run test` before changing shared tooling. For complete builds require independent state fixtures and report the exact coverage. Report paths, language, active fork, original or overridden rules, dispatch, CI and cache results, costs if known, and unsupported behavior. Never describe a kernel or an unexecuted plan as a complete EVM.
