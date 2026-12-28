# Guillotine Factory

> Read [.agents/skills/guillotine-factory/SKILL.md](.agents/skills/guillotine-factory/SKILL.md). Build me a Python EVM with Mini dispatch, paged memory and Cancun rules. Run Smithers CI, show me a trace that returns 42, then switch to scheduled dispatch and prove both agree.

Choose how your interpreter works in Markdown. Smithers turns those decisions into a graph of documents, tests and source files, then assembles the result in an empty directory. You can change one decision without asking an agent to regenerate the whole program.

## Try a build

Use Node 26.15.1 and Bun 1.4.5 to match [CI](.github/workflows/ci.yml), plus Python 3.9+. For Rust builds and the full test matrix, put stable Rust and Cargo on PATH. The ten recorded kernels run offline after installation.

The factory creates the output directories. If `.vibe/mini` or `.vibe/scheduled` already exists, choose a new name in both command blocks.

```sh
bun install --frozen-lockfile --ignore-scripts
bun run compile
node factory.mjs ci --language python --choice memory=paged --fork cancun --out .vibe/mini
node factory.mjs ci --language python --choice memory=paged --fork cancun --architecture guillotine --out .vibe/scheduled
```

Run `node --test tests/vectors.test.mjs` to check the kernel vectors without compiling a VM. CI validates the generated cases before compilation. If a case lacks VM input, status or gas, fix the named vector in its kernel prompt and regenerate it.

Run the same bytecode in both. This adds 20 and 22, writes one 32-byte word and returns it.

```sh
for vm in mini scheduled; do
  (cd .vibe/$vm/workspace && echo '{"code":"601460160160005260206000f3","gas":24,"trace":true}' | python3 -B src/integration.py)
done
```

Both runs should return `"status": "ok"`, a 32-byte `output` ending in `2a` and zero gas remaining. The five `PUSH1` instructions cost 15 gas in total. `ADD` and `MSTORE` cost 3 each, and [expanding memory](prompts/kernel/memory.md) to the first word costs another 3. Try changing `gas` to 23 to see `out_of_gas` in both runs.

See [the build guide](docs/build.md) for fresh run directories, agent authoring and custom CI.

## Build Rust in parallel

```sh
node factory.mjs ci --language rust
node factory.mjs plan --language rust --cold
```

The first command replays verified records and compiles a fresh release binary. The second previews a cold build without invoking an agent. The [shared Rust contract](prompts/ports/rust.md) lets six opcode and dispatch modules plus the CLI start together. Changing dispatch requires just one new source answer when that variant is missing. [How to use or add a contract](docs/build.md#parallel-kernel-authorship).

## Pick your interpreter

| Decision | Start here | What changes |
| --- | --- | --- |
| Dispatch | [Mini](prompts/architecture/mini.md) · [Guillotine](prompts/architecture/guillotine.md) | Execute the byte stream directly or predecode it with original PC mappings. |
| Language | [JavaScript](prompts/languages/javascript.md) · [Python](prompts/languages/python.md) · [Rust](prompts/languages/rust.md) · [new adapter](prompts/languages) | Keep the same bytecode contract and vectors. Generate language-specific implementations. |
| Representation | [Paged memory](prompts/decisions/memory/paged.md) · [Four-limb arithmetic](prompts/decisions/arithmetic/limbs.md) · [Storage overlay](prompts/decisions/storage/overlay.md) | Add a focused prompt to the owning module. The last two choices require authoring. |
| Rules | [80 EIP prompts](prompts/eips) · [Activation table](prompts/eips.json) | Select a fork or try an override. For example, disable [PUSH0](prompts/eips/3855.md) and check the fault. |
| Full architecture | [37 modules](prompts/features) · [Guillotine profile](products/guillotine.json) · [Mini profile](products/mini-full.json) | Select host, journal, state, transactions, precompiles, tracing, optimization and embedding features. |

## What runs today

**Recorded and tested** — The [single-frame kernel](prompts/design/kernel.md) runs with both dispatch strategies in Rust, JavaScript and Python. JavaScript and Python also have paged memory records. Run `bun run test` for all ten. [Smithers CI](Guillotine.vibe) compiles each variant and checks gas, stack, output, faults, traces, activation boundaries, memory overlap and repeatability. Tests also change an opcode implementation and corrupt a cache blob to check that failures are detected.

**Requires generation** — The complete [Guillotine](https://github.com/evmts/guillotine) and [Guillotine Mini](https://github.com/evmts/guillotine-mini) designs have 106 and 88 planned actions. Run `node factory.mjs plan --product products/guillotine.json` to inspect the graph. These plans require an author, a working target toolchain and [Ethereum execution fixtures](https://github.com/ethereum/execution-specs) for state checks. The recorded kernels omit transactions, calls, persistent state and block execution. They are experimental interpreters with no mainnet conformance claim.

## Can it pass Ethereum state tests in ten minutes?

That is a target. The recorded kernels cannot execute state tests. For the direct Rust state interpreter, Smithers reuses [23 starter test modules](records-state/manifest.json) against [shared Rust interfaces](prompts/ports/rust-complete.md). That leaves 23 independent implementation requests ready together, down from 46 total requests without records.

```sh
node factory.mjs build --product products/rust-state.json --tests-only
node factory.mjs plan --product products/rust-state.json
```

The first command materializes tests and interfaces without invoking an agent. The second shows the remaining work. Use `--cold` on the plan to inspect both stages. The tests compile and reject broken implementations. A complete VM and a passing Ethereum suite still require real authoring and conformance work.

The [ten-minute benchmark](docs/build.md#ten-minute-benchmark) pins inputs, checks case counts, runs state batches in parallel and rejects a missed deadline. A kernel pass, a partial fixture set and a full Ethereum conformance result are separate claims.

## How reuse works

The [VibeLang flow](Guillotine.vibe) establishes a shared contract, then runs independent feature lanes in parallel. Each lane writes documentation, tests and implementation in that order. Adapters with a fixed interface can author integration alongside handlers. Other targets still use the finished source to generate integration. CI compiles the actual assembled files before running independent checks.

A kernel has 25 actions. A language change keeps 17 keys, a dispatch change keeps 22 in Rust and 21 in JavaScript or Python, and a fork change keeps 24. An already recorded target can hit every key. A missing implementation stops replay and exposes an [author packet](docs/build.md#author-an-unrecorded-step). No agent is contacted automatically.

[Generation records and attribution](NOTICE.md) · [How to extend the factory](docs/build.md) · [CI tests](tests/factory.test.mjs)

## Check regeneration against upstream

After installing dependencies and compiling the factory, point it at an existing [evmts/guillotine](https://github.com/evmts/guillotine) clone. Refresh the remote tracking branch first.

```sh
git -C ../guillotine fetch origin main
node tools/reproduce.mjs ../guillotine --choice memory=paged --language python --fork cancun
```

This runs the recorded CI build twice in separate empty output directories. A changed, missing or additional generated source file fails the repeat check. The command saves both runs and a `comparison.json` in the printed evidence directory.

The report also compares exact relative paths and Git blob IDs against the fetched upstream commit. It includes recognized source and test extensions, excludes symlinks, dependency directories and local build caches, and lists every difference. Upstream code is never executed. Set `REQUIRE_SOURCE_PARITY=1` to exit with code 2 on any upstream source difference. Reproducing the recorded example alone does not establish full behavioral or source parity.

## Benchmark offline planning

After installing dependencies and running `bun run compile`, run `bun run bench` from the repository root.
It plans all 25 actions in `products/mini.json` with the pinned `records.sha256` and checks every record.
The control (`separate`) verifies the directory before previewing. The CLI path (`combined`) verifies hits during preview and checks remaining entries before returning.
Both must produce identical rows with every action reused. No agent runs or files are generated.

The JSON reports wall and process CPU milliseconds per plan, including prompt and record reads but excluding runtime startup and output comparisons.
After a parity check and two warmup pairs, nine pairs alternate execution order. Compare medians and ranges on the same machine and Node version.
If verification fails, check that the product, prompts, records and digest come from the same revision.

## Tested behavior

<!-- smithers:examples -->
- Reproduction reports changed, missing and extra files separately and rejects symbolic links. [Test](https://github.com/evmts/guillotine-factory/blob/main/tests/reproduce.test.mjs#L9)
- The comparison checks the remote tracking revision and rejects another project. [Test](https://github.com/evmts/guillotine-factory/blob/main/tests/reproduce.test.mjs#L32)
<!-- tests 762576b1d011559a284f37cfbcf3f780a53bcb2c6ce3d6ead913b38eb6673913 -->
<!-- /smithers:examples -->

[Refresh these examples](https://github.com/smithersai/action/blob/40d0826e9f0fab38e189aa64ab8fa6a25af23303/docs/README.md) after changing the tests.
