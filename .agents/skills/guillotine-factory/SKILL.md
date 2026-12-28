---
name: guillotine-factory
description: Build, customize and test a Guillotine or Guillotine Mini EVM interpreter with Smithers. Use for language ports, bytecode kernels, fork or EIP experiments, dispatch and memory choices, feature prompts, generation records, and execution fixture CI in this repository.
---

# Build an interpreter

Work from the repository root. Read [the build guide](../../../docs/build.md) for flags, generation packets, safety and complete-profile fixtures. Inspect Git status first and preserve existing work. Treat prompts, adapters, generated files and CLI authors as code requiring review. Use an isolated runner without secrets or network access for untrusted output.

1. Match [CI](../../../.github/workflows/ci.yml) with Node 26.15.1 and Bun 1.4.5. Check Python 3.9+. Run `bun install --frozen-lockfile --ignore-scripts` and `bun run compile`. Check stable Rust and Cargo on PATH for Rust or the full test matrix. Use a trusted checkout. No inference service is required for recorded variants.
2. Start from [mini](../../../products/mini.json) for the portable single-frame subset. Select architecture, language, fork, optional choices and EIP overrides independently. Use [Guillotine](../../../products/guillotine.json) or [Mini full](../../../products/mini-full.json) only for a request for the complete architecture. For state-test work start with [rust-state](../../../products/rust-state.json). It drops optional optimization and tooling modules. The [complete Rust interfaces](../../../prompts/ports/rust-complete.md) allow every test lane to start together, followed by its own implementation. Explain scope and missing records before starting expensive generation. Keep a custom product in a new JSON file. Avoid modifying published records.
3. Read the relevant Markdown under prompts. Run `node factory.mjs plan --product FILE`. Rust kernels use a fixed [machine contract](../../../prompts/ports/rust.md). Author all seven cold packets independently, including CLI integration. For Rust state work, preview `node factory.mjs plan --product products/rust-state.json`. Inspect the 23 prepared test modules with `build --product products/rust-state.json --tests-only`. Author the ready implementations concurrently within budget and add missing test cases. Preparation alone never establishes conformance. Change the shared interface only for changes that affect every consumer. An EIP change belongs in the rule table or its owning module. A new design decision belongs under prompts/decisions/LANE. Keep tests independent of implementation. For a new language add a Markdown adapter with the four command arrays and explain toolchain requirements.
4. When all outputs are ready, run `node factory.mjs ci --product FILE`. To author misses yourself follow the packet loop in the guide. Read the packet's system and prompt, inspect its exact test and contract inputs, then write one raw file per step key. Never substitute an existing client, hardcode expected answers or modify recorded blobs. Review fresh code before executing. Do not use paid services, upload records or publish without authorization.
5. Exercise a bytecode example the user cares about. Show the output and at least one meaningful edge case. Run `bun run test` before changing shared tooling. For complete builds require independently pinned state fixtures and report the exact fork and case coverage. Read the guide’s ten-minute benchmark section. Time cold authoring separately and disclose it when reporting end-to-end results. Report paths, language, active fork, original or overridden rules, dispatch, CI and cache results, costs if known, and unsupported behavior. Never describe a kernel or an unexecuted plan as a complete EVM.

## Tested behavior

<!-- smithers:examples -->
- Reproduction reports changed, missing and extra files separately and rejects symbolic links. [Test](https://github.com/evmts/guillotine-factory/blob/main/tests/reproduce.test.mjs#L9)
- The comparison checks the remote tracking revision and rejects another project. [Test](https://github.com/evmts/guillotine-factory/blob/main/tests/reproduce.test.mjs#L32)
<!-- tests 762576b1d011559a284f37cfbcf3f780a53bcb2c6ce3d6ead913b38eb6673913 -->
<!-- /smithers:examples -->
