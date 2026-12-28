# Building a variant

Use a trusted checkout with Node 26.15.1 and Bun 1.4.5 to match [CI](../.github/workflows/ci.yml). Install Python 3.9 or newer. For Rust and the full matrix, put stable Rust and Cargo on PATH (tested with 1.99). Run from the repository root.

```sh
bun install --frozen-lockfile --ignore-scripts
bun run compile
node factory.mjs plan
node factory.mjs ci --out .vibe/demo
(cd .vibe/demo/workspace && echo '{"code":"6014601601","gas":9,"trace":true}' | node src/integration.mjs)
```

Expect stack `["2a"]`, trace `[0,2,4]`, status `ok` and zero remaining gas. The working directory supplies rules.json. Python uses `python3 -B src/integration.py`. The [wire format](../prompts/design/kernel.md) defines JSON lines with unprefixed hex. Keep inputs small. These development kernels buffer lines and optional traces and have no hostile workload isolation.

Omit `--out` for a unique .vibe run directory. Named runs require a new directory under an existing parent. Inspect workspace/, run-report.json, store/factory.sqlite and ci-report.json. A build report records authorship and reuse. Only a passing CI report for the same execution establishes the measured checks.

Compilation bundles the Smithers host once. The CLI checks its source and bundle digests on startup. Changes to factory JavaScript use the current source directly. Recompile after VibeLang or dependency changes. Product files, Markdown, records and fixtures are read live.

The default replay uses Smithers’ in-memory artifact store for the second copy of verified seed bytes. New recordings still write fresh artifacts to disk. The SQLite journal, workspace, verified records and reports remain on disk. Use `--persist-artifacts` to retain a second on-disk copy of restored artifacts too.

## Make a choice

Copy a product JSON file or pass flags. The `--enable`, `--disable` and `--options` flags replace their corresponding lists. The `--choice` flag overrides only the lanes you name. Pass an empty string to clear a list or all choices.

| Field | Examples and constraints |
| --- | --- |
| scope | `kernel` for a portable bytecode frame or `complete` for the architecture including transactions, state and host services. Select in the product file. |
| architecture | `--architecture mini` streams bytes. `--architecture guillotine` decodes a schedule with original PCs. |
| language | `--language python` or `javascript` for verified kernels with both memory choices. Rust supports linear memory with both dispatch strategies. Go and Zig have starting adapters requiring authoring. |
| fork | `--fork cancun`. See [the ordered fork list](../factory/prompts.mjs) and [EIP registry](../prompts/eips.json). The table models the upstream project's choices, including proposals. It is not a mainnet release calendar. |
| enable, disable | `--disable 3855,5656` is a custom experiment. Kernel gates cover 140, 145, 160, 1153, 3855, 5656 and 7939. The generated history table preserves original activation boundaries. Overrides affect the selected default set only. |
| choices | `--choice memory=paged` adds [one decision](../prompts/decisions/memory/paged.md) to the memory lane. JSON equivalent `"choices":{"memory":"paged"}`. Multiple choices use commas. |
| options | Complete only. `--options fusion,jit,parallel,trace,abi,wasm,chains,rollups,devtools,proofs,network`. Fusion and JIT require scheduled execution. Rollups require chains. Developer tools require tracing. Experimental pq requires bogota. |

For a custom memory policy, write prompts/decisions/memory/my_policy.md. Specify invariants and failure cases. Add independent tests to the owned Markdown vectors and to factory/checks.mjs where appropriate. Use `--choice memory=my_policy`. To add another language, start with a [language brief](../prompts/languages), choose a lowercase ID, define a file extension and compile, run, unit and state argv arrays. Specify a module ABI, toolchain, numeric safety and tests. The first JSON fence is executable configuration. Add any required manifest or test layout support to factory/ci.mjs and factory/prompts.mjs. A language brief alone does not guarantee a working port.

## Parallel kernel authorship

The [Rust contract](../prompts/ports/rust.md) fixes the shared machine, word representation, faults and function signatures. It contains no opcode handlers. To see the seven ready requests with no cache or model call, run this after compilation.

```sh
node factory.mjs plan --cold --language rust --packets .vibe/rust-requests
```

The graph renders 18 local files including the contract and executable vectors. Once a module has its contract, document and vectors, it can start immediately. CLI integration only needs the stable signatures. The flow joins at compilation. A changed handler that violates a signature fails the build. A change to the shared source invalidates all seven consumers. To change just one implementation, put a decision in that lane, for example `--language rust --choice arithmetic=limbs`.

In the local CLI author mode, fixed-contract kernels default to seven concurrent calls. Use `--jobs` to lower this. Other profiles default to four. The total call ceiling still comes from `--limit`. Interactive agents can answer the ready packets in any order. Complete profiles without predeclared ports still generate the host API before its consumers and integrate against their source.

To opt another kernel adapter in, set `"kernelContract":true` in its configuration and add prompts/ports/LANGUAGE.md. The first fenced source block is the authoritative contracts module. Include all handler, dispatch and CLI conventions inside that block. Ensure its language can compile each consumer independently of peer implementations. Keep the fallback when these interfaces cannot be fixed. Add a compile failure control and a cross-language differential test before trusting the port.

## Author an unrecorded step

Run a concrete example that changes arithmetic representation. Use the same product and flags in every round. Packet directories are deliberately single-use.

```sh
mkdir -p .vibe/answers
node factory.mjs plan --choice arithmetic=limbs --answers .vibe/answers --packets .vibe/round1
```

1. Open each ready JSON packet. Follow its system and prompt, including declared inputs. Write the complete requested source, without fences, to `.vibe/answers/<stepKey>.txt`. Do not touch the workspace. An agent may answer independent packets concurrently.
2. Re-plan with the same answers and a new packet directory. New inputs expose the next requests. A changed response invalidates dependent keys. Repeat until no author or pending rows remain. Review the answers.
3. Record, inspect the complete output, then test in isolation.

```sh
node factory.mjs record --choice arithmetic=limbs --answers .vibe/answers --out .vibe/variant
node factory.mjs ci --choice arithmetic=limbs --records .vibe/variant/records --reviewed
```

Use `--cold` on plan and record for no seeded inputs. Default interactive author identity is codex-session. If another agent authors the entire program use `--model NAME` on plan and record. A different provider or model identity invalidates the code it owns. The records, adjacent .sha256 and .identity.json files form the portable result. Never replace the trusted digest based on an untrusted download.

For a trusted local author executable use `node factory.mjs record --agent /absolute/path --model MODEL --limit 8 --jobs 3`. The executable reads one JSON object on stdin containing stepKey, id, path, model, system, task and prompt, and writes only the requested UTF-8 file on stdout. The host sets a fresh working directory and HOME, passes PATH, bounds stdout to 1 MiB and sets a 180-second timeout. Limit counts invocations, including failures. It is not a dollar budget. Both exported plan packets and executable input carry the declared author label in `model`. The factory cannot verify which model served a request. For a pinned model, the executable must request that exact ID with fallback disabled and verify the runtime report on every call. Exit nonzero without returning source if the runtime reports a different model or cannot confirm it. No shell, automatic repair or paid provider is configured. Review the executable, PATH and adapters before use. File declarations and a fresh directory are not an OS sandbox. CI executes the configured commands. Use a disposable offline environment without secrets for generated code.

If recording fails after some steps finish, review the saved answers and check for the `records.sha256` and `records.identity.json` files beside the run’s `records` directory. Retry with `--records` pointing to that directory, a new `--out`, and the same product, author and model. Omit `--cold` and set `--limit` to cover the remaining calls.

## Complete architecture

```sh
node factory.mjs plan --product products/guillotine.json
node factory.mjs plan --product products/mini-full.json
node factory.mjs plan --product products/rust-state.json
node factory.mjs build --product products/rust-state.json --tests-only
node factory.mjs plan --product products/guillotine.json --language rust --cold
```

Use the same packet loop. Complete builds generate unit tests as source before writing each implementation. Keep the shared contract small enough to let each feature compile against its ports. With a fixed interface, integration can start from the declared signatures. Otherwise integration waits for the module sources and fork table. Run CI only after reviewing all generated files. Supply a trusted Ethereum GeneralStateTests JSON file and an independently pinned SHA-256 digest.

```sh
node factory.mjs ci --product products/guillotine.json --records .vibe/variant/records --reviewed --fixtures FILE.json --digest SHA256
```

The [complete protocol](../prompts/design/complete.md) specifies state requests. Use public fixture accounts only. The runner sends env, pre, config, transaction, indexes and fork. It withholds expected post-state, compares state root, logs hash and exception, and rejects unsupported forks, empty suites or missing results. See an [official example](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/packages/testing/src/execution_testing/specs/tests/fixtures/chainid_cancun_state_test_tx_type_0.json). A passing file proves only the submitted cases. Full fork coverage, blockchain tests, fuzzing, security review and performance qualification are separate work. No complete-profile binaries or passing full-suite results are distributed here.

## Ten-minute benchmark

[Guillotine's ReleaseFast job with fusion disabled](https://github.com/evmts/guillotine/actions/runs/49971085343/job/154029238050) took 316 seconds in the official state-test step. That job started from existing Zig source with [pinned fixtures](https://github.com/evmts/guillotine/blob/bca6022b68430c50177df346286a5ad6cf8e9655/scripts/fetch-eest-fixtures.sh) already available. It passed 66,652 Frontier through Osaka cases and skipped 16,907 Amsterdam cases. That is a scoped upstream reference measurement. The factory has no complete-profile passing result. The [Ethereum release](https://github.com/ethereum/execution-specs/releases/tag/tests@v21.0.3) contains more than that state-test subset. Never report only the supported subset as all Ethereum tests.

### Minimize the work before compilation

Choose [rust-state](../products/rust-state.json) for the complete direct interpreter and core state transition without optional JIT, fusion, network, rollup, proof or developer tooling. The same [Rust interface](../prompts/ports/rust-complete.md) also works as the starting contract for the larger profiles. The contract and two independent boundary tests are rendered deterministically. The Rust compiler checks the contract in factory CI. Production cryptographic providers, transaction processing and opcode implementations still need to be authored, integrated and verified. The current Rust adapter assumes an offline dependency-free build. Review, pin and provision any required audited cryptographic dependencies before targeting full conformance.

| Rust product | Cold author calls | Reusable test modules | Remaining author calls |
| --- | ---: | ---: | ---: |
| rust-state | 46 | 23 | 23 |
| mini-full with Rust | 56 | 22 | 34 |
| guillotine with Rust | 68 | 21 | 47 |

The default Rust complete profiles load [independent test records](../records-state/manifest.json). Exact hits preserve the original test author even if the implementation model changes. A changed contract or test brief requires fresh tests from your selected author. Use `--cold` for an entirely unseeded run. Use `record --tests-only` with your own answers to prepare tests independently. The preparation flow cannot run CI or certify a VM.

[Negative controls](../tests/prepared.test.mjs) compile the 23 starter modules against intentionally incorrect implementations. Every module must catch a failure. These initial cases cover examples such as wide reductions, overlapping MCOPY, reverted writes and invalid transactions. Implementers must add the remaining cases in each feature brief. Keep the independent tests intact and run all tests on the resulting VM.

Every module uses the shared interface. Independent integration authors wire the declared ports. Each module's implementation starts when its own tests finish and an author slot is free. Keep the default of four slots or supply `--jobs N` up to 36 when your provider and budget permit. The call limit is independent. No automatic retries or provider calls occur on replay.

With 23 slots, rust-state needs one author stage with prepared tests or two without. These are lower bounds before repairs. To fit a hypothetical 316-second build and state run inside 600 seconds, every other step together would have to take less than 284 seconds. Provider queues, long outputs, compilation errors, repairs and fresh setup can consume that allowance quickly. An upstream duration cannot predict the generated program's runtime.

### Run a pinned state suite

1. Obtain the official archive independently and verify it against its published digest. For tests@v21.0.3 the fixtures.tar.gz SHA-256 is `46bd48fb71a23da084218fe856fe442ab0c8d00c85c1c1aead0d2a965804fd24`. Use a trusted extracted state_tests directory containing only JSON fixtures. Keep the original archive outside the generated workspace.
2. Run `node factory.mjs inventory --fixtures PATH` on that trusted tree. Inspect fork counts. Record the scope, count and digest separately. The directory digest covers relative paths and each file's SHA-256 in sorted traversal order. A single file keeps its raw SHA-256. Do not compute a new expected digest from an untrusted candidate at test time.
3. After authoring and review, supply the pinned values. The example assumes an isolated runner with reviewed records and environment variables set to the trusted fixture values.

```sh
node factory.mjs ci --product products/rust-state.json \
  --records .vibe/variant/records --reviewed \
  --fixtures "$STATE_TESTS" --digest "$SUITE_DIGEST" --expect-cases "$CASE_COUNT" \
  --state-jobs 4 --max-ms 600000
```

The directory path requires an exact case count. A changed file, unsupported fork, wrong result count, bad state root, logs hash or exception fails CI. The Osaka profile will reject an unfiltered suite containing Amsterdam cases. Report a separately pinned subset with its precise exclusions. The state adapter does not implement blockchain, transaction-only or engine API test formats.

Workers pull batches as slots free up. Each batch contains up to 256 cases or about 8 MiB of request data. A larger single case travels alone. Each worker launches the adapter once per batch. The limit is 32 workers. Memory scales with the largest parsed fixture file and in-flight batches. The runner reports totals by fork, throughput, build execution ID, fixture digest and time in ci-report.json.

`--max-ms` is a pass/fail threshold checked after execution. It measures the CI process including module loading, replay, fixture inventory, compilation and all checks. It does not terminate long-running jobs, include dependency installation, fetch fixtures or time earlier authoring. For a cold end-to-end claim start a separate wall clock before generating the first file and stop after the final passing CI result. Include repairs, review time and any setup in scope. Publish the exact commit, hardware, author concurrency, model, fork scope, failures, skipped cases and reuse counts.

## Tested behavior

<!-- smithers:examples -->
- Reproduction reports changed, missing and extra files separately and rejects symbolic links. [Test](https://github.com/evmts/guillotine-factory/blob/main/tests/reproduce.test.mjs#L9)
- The comparison checks the remote tracking revision and rejects another project. [Test](https://github.com/evmts/guillotine-factory/blob/main/tests/reproduce.test.mjs#L32)
<!-- tests 762576b1d011559a284f37cfbcf3f780a53bcb2c6ce3d6ead913b38eb6673913 -->
<!-- /smithers:examples -->
