import test from "node:test"
import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { verify } from "../factory/ci.mjs"
import { previewSteps, runFactory } from "../factory/engine.mjs"
import { authorSettings } from "../factory/prompts.mjs"
import state from "../products/rust-state.json" with { type: "json" }

const prepared = {
  product: state,
  author: authorSettings({ model: "different-implementation-model" }),
  seedDir: "records-state",
  expectedSeedDigest: readFileSync("records-state.sha256", "utf8").trim(),
}

test("the Rust state profile opens all 23 implementation lanes at once and retains test authorship", async () => {
  const rows = await previewSteps(prepared)
  assert.equal(rows.filter((r) => r.status === "reuse").length, 50)
  const ready = rows.filter((r) => r.status === "author")
  assert.equal(ready.length, 23)
  assert(ready.every((r) => r.path.startsWith("src/") && r.request.prompt.includes("remaining requirements")))
  const changed = await previewSteps({ ...prepared, product: { ...state, choices: { arithmetic: "limbs" } } })
  assert.deepEqual(
    changed.filter((row, i) => row.stepKey !== rows[i].stepKey).map((r) => r.id),
    ["arithmetic-doc", "arithmetic-test", "arithmetic"],
  )
  assert.equal(changed.find((r) => r.id === "arithmetic-test").status, "author")
  assert.equal(changed.find((r) => r.id === "arithmetic").status, "pending")
  assert.equal(changed.filter((r) => r.status === "reuse").length, 48)
  const cold = await previewSteps({ ...prepared, seedDir: ".vibe/unseeded", expectedSeedDigest: null })
  assert.equal(cold.filter((r) => r.status === "pending").length, 23)
  assert.equal(cold.filter((r) => r.status === "author" && r.id.endsWith("-test")).length, 23)
})

// Negative controls only. Each deliberately broken port returns a plausible
// but wrong result. These never enter the workspace, seed or factory report.
const handler = "(_: &mut Host, _: &mut Frame, _:u8, _:Word)->ResultOf<()> {Ok(())}"
const precompile = "(_: &mut Host,_:Address,_:&[u8],_:u64)->ResultOf<Option<(Bytes,u64)>> {Ok(None)}"
const mutants = {
  forks: "(_:Fork,_:&std::collections::BTreeSet<u32>,_:u8)->Option<u64>{Some(0)}",
  journal: "(_: &mut Host,_:Change)->ResultOf<usize>{Ok(0)}",
  blocks:
    "(_: &mut Host,_:&Block)->ResultOf<BlockResult>{Ok(BlockResult{receipts:vec![],root:[0;32],receipts_root:[0;32],tx_root:[0;32],requests:vec![]})}",
  transactions:
    "(_: &mut Host,_:&Tx)->ResultOf<Receipt>{Ok(Receipt{status:Exit::Return(vec![]),gas_used:0,logs:vec![],root:[0;32],logs_hash:[0;32]})}",
  provider: "(_:&Host,_:Address)->ResultOf<Option<Account>>{Ok(None)}",
  blobs: "(_:&mut Host,_:&[u8])->ResultOf<Bytes>{Ok(vec![])}",
  delegation: "(_:&mut Host,a:Address)->ResultOf<Address>{Ok(a)}",
  trie: "(_:&Accounts)->ResultOf<Hash>{Ok([0;32])}",
  precompiles: precompile,
  curves: precompile,
  dispatch: "(_: &mut Host,_: &mut Frame)->ResultOf<Exit>{Ok(Exit::Return(vec![]))}",
}

test("compile every prepared Rust test and require each module to reject an incorrect implementation", async (t) => {
  mkdirSync(".vibe", { recursive: true })
  const dir = mkdtempSync(resolve(".vibe", "prepared-"))
  t.after(() => rmSync(dir, { force: true, recursive: true }))
  const outDir = join(dir, "run")
  const report = await runFactory({ ...prepared, outDir, testsOnly: true })
  await assert.rejects(verify(state, report), /cannot verify a VM/)
  assert.equal(report.artifactStore, "memory")
  assert.equal(report.hits, 50)
  assert.equal(report.journaledEvidenceCount, 50)
  assert.equal(report.misses, 0)
  assert(existsSync(join(outDir, "store/factory.sqlite")))
  assert.deepEqual(
    Object.keys(report.files).filter((path) => path.startsWith("src/")),
    ["src/contracts.rs"],
  )
  const cwd = join(dir, "negative")
  cpSync(report.workDir, cwd, { recursive: true })
  const modules = Object.keys(report.files).filter(
    (f) => f.startsWith("tests/test_") && f !== "tests/test_contracts.rs",
  )
  assert.equal(modules.length, 23)
  // One rustc invocation checks every module in isolation against its Ports type.
  const code = modules.map((path) => {
    const id = path.slice("tests/test_".length, -3)
    if (id !== "integration")
      writeFileSync(
        join(cwd, "src", id + ".rs"),
        "use super::contracts::*; pub fn " +
          id +
          (mutants[id] ?? handler) +
          " fn signature(p:&mut Ports){p." +
          id +
          "=" +
          id +
          ";}",
      )
    return '#[path="' + path + '"] mod test_' + id + ";"
  })
  writeFileSync(join(cwd, "audit.rs"), code.join("\n"))
  execFileSync("rustc", ["--edition=2021", "--test", "-A", "warnings", "audit.rs", "-o", "audit"], {
    cwd,
    env: { ...process.env, CARGO_BIN_EXE_vm: "/bin/cat" },
    stdio: "pipe",
    timeout: 60000,
  })
  const result = spawnSync("./audit", ["--test-threads=1"], { cwd, encoding: "utf8", timeout: 15000 })
  assert.equal(result.status, 101, result.stderr)
  for (const path of modules)
    assert.match(result.stdout, new RegExp("test " + path.slice(6, -3) + "::.*FAILED"), path)
  const durable = await runFactory({
    ...prepared,
    outDir: join(dir, "durable"),
    persistArtifacts: true,
    testsOnly: true,
  })
  assert.equal(durable.artifactStore, "filesystem")
  assert.deepEqual(durable.files, report.files)
  await assert.rejects(runFactory({ ...prepared, outDir: join(dir, "unprepared") }), /No verified record/)
})
