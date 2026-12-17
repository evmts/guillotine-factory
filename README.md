# Guillotine Factory

> Read [.agents/skills/guillotine-factory/SKILL.md](.agents/skills/guillotine-factory/SKILL.md). Build me a Python EVM with Mini dispatch, paged memory and Cancun rules. Run Smithers CI, show me a trace that returns 42, then switch to scheduled dispatch and prove both agree.

Choose how your interpreter works in Markdown. Smithers turns those decisions into a graph of documents, tests and source files, then assembles the result in an empty directory. You can change one decision without asking an agent to regenerate the whole program.

## Try a build

Use Node 24, Bun 1.4.5 and Python 3.9+. The eight recorded kernels run offline after installation.

```sh
bun install --frozen-lockfile --ignore-scripts
bun run compile
node factory.mjs ci --language python --choice memory=paged --fork cancun --out .vibe/mini
node factory.mjs ci --language python --choice memory=paged --fork cancun --architecture guillotine --out .vibe/scheduled
```

Run the same bytecode in both. This adds 20 and 22, writes one 32-byte word and returns it.

```sh
for vm in mini scheduled; do
  (cd .vibe/$vm/workspace && echo '{"code":"601460160160005260206000f3","gas":24,"trace":true}' | python3 -B src/integration.py)
done
```

Both results should end in `2a` with zero gas remaining. See [the build guide](docs/build.md) for fresh run directories, agent authoring and custom CI.

## Pick your interpreter

| Decision | Start here | What changes |
| --- | --- | --- |
| Dispatch | [Mini](prompts/architecture/mini.md) · [Guillotine](prompts/architecture/guillotine.md) | Execute the byte stream directly or predecode it with original PC mappings. |
| Language | [JavaScript](prompts/languages/javascript.md) · [Python](prompts/languages/python.md) · [new adapter](prompts/languages) | Keep the same bytecode contract and vectors. Generate language-specific implementations. |
| Representation | [Paged memory](prompts/decisions/memory/paged.md) · [Four-limb arithmetic](prompts/decisions/arithmetic/limbs.md) · [Storage overlay](prompts/decisions/storage/overlay.md) | Add a focused prompt to the owning module. The last two choices require authoring. |
| Rules | [80 EIP prompts](prompts/eips) · [Activation table](prompts/eips.json) | Select a fork or try an override. For example, disable [PUSH0](prompts/eips/3855.md) and check the fault. |
| Full architecture | [37 modules](prompts/features) · [Guillotine profile](products/guillotine.json) · [Mini profile](products/mini-full.json) | Select host, journal, state, transactions, precompiles, tracing, optimization and embedding features. |

## What runs today

**Recorded and tested** — The [single-frame kernel](prompts/design/kernel.md) runs in two languages × two dispatch strategies × two memory layouts. Run `bun run test` for all eight. [Smithers CI](Guillotine.vibe) compiles each variant and checks gas, stack, output, faults, traces, activation boundaries, memory overlap and repeatability. Tests also change an opcode implementation and corrupt a cache blob to check that failures are detected.

**Requires generation** — The complete [Guillotine](https://github.com/evmts/guillotine) and [Guillotine Mini](https://github.com/evmts/guillotine-mini) designs have 106 and 88 planned actions. Run `node factory.mjs plan --product products/guillotine.json` to inspect the graph. These plans require an author, a working target toolchain and [Ethereum execution fixtures](https://github.com/ethereum/execution-specs) for state checks. The recorded kernels omit transactions, calls, persistent state and block execution. They are experimental interpreters with no mainnet conformance claim.

## How reuse works

The [VibeLang flow](Guillotine.vibe) establishes a shared contract, then runs independent feature lanes in parallel. Each lane writes documentation, tests and implementation in that order. Integration reads the actual files. CI compiles once before running independent checks.

A kernel has 25 actions. A language change keeps 17 keys, a dispatch or memory change keeps 21, and a fork change keeps 24. An already recorded target can hit every key. A missing implementation stops replay and exposes an [author packet](docs/build.md#author-an-unrecorded-step). No agent is contacted automatically.

[Generation records and attribution](NOTICE.md) · [How to extend the factory](docs/build.md) · [CI tests](tests/factory.test.mjs)
