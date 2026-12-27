import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync, writeFileSync, readdirSync, mkdtempSync, cpSync, mkdirSync, rmSync } from "node:fs"
import { join, resolve } from "node:path"
import { planFor, previewSteps, runFactory } from "../factory/engine.mjs"
import { authorSettings, makeSteps, rules, proposals, adapter } from "../factory/prompts.mjs"
import { Effect, ManagedRuntime } from "effect"
import { CacheStore } from "@smthrs/step-cache"
import {
  hydrateSeed,
  openStoreLayer,
  lookupCache,
  readSeedManifest,
  sha256,
  verifySeedDir,
} from "../factory/cache.mjs"
import { compare, compareStates, states, properties } from "../factory/checks.mjs"
import { inspectInventory, stateSuite, runStateSuite } from "../factory/suite.mjs"
import { verify, execute } from "../factory/ci.mjs"
import mini from "../products/mini.json" with { type: "json" }
import full from "../products/guillotine.json" with { type: "json" }
import stateProfile from "../products/rust-state.json" with { type: "json" }
import direct from "../products/mini-full.json" with { type: "json" }

const seedDir = "records",
  expectedSeedDigest = readFileSync("records.sha256", "utf8").trim()
const settings = { seedDir, expectedSeedDigest, author: authorSettings({}) }
const scratch = (t) => {
  mkdirSync(".vibe", { recursive: true })
  const path = mkdtempSync(resolve(".vibe", "test-"))
  t.after(() => rmSync(path, { force: true, recursive: true }))
  return path
}

test("all profiles have one writer per artifact and documented fork activations", () => {
  assert.equal(Object.keys(proposals).length, 80)
  const optional = Object.keys(proposals)
    .filter((n) => proposals[n].optional)
    .map(Number)
  const max = { ...full, fork: "bogota", options: [...full.options, "network", "pq"], enable: optional }
  const all = makeSteps(max)
  for (const [n, { lane }] of Object.entries(proposals)) {
    const rule = readFileSync("prompts/eips/" + n + ".md", "utf8").trim()
    assert(rule.includes("https://eips.ethereum.org/EIPS/eip-" + n + ")"))
    assert(all.find((s) => s.id === lane + "-doc")?.fixed.includes(rule), "Missing EIP " + n)
  }
  assert.equal(all.filter((s) => s.id.endsWith("-doc")).length, readdirSync("prompts/features").length)
  for (const [product, count] of [
    [mini, 25],
    [direct, 88],
    [full, 106],
    [max, 112],
  ]) {
    const { steps } = planFor(product)
    assert.equal(steps.length, count)
    assert.equal(new Set(steps.map((s) => s.path)).size, count)
    for (const s of steps.filter((s) => s.id.endsWith("-test"))) {
      const base = s.id.slice(0, -5)
      assert(s.dependsOn.includes(base + "-doc"))
      assert(steps.find((step) => step.id === base).dependsOn.includes(s.id))
    }
  }
  for (const language of ["javascript", "python", "go", "rust", "zig"])
    assert.equal(makeSteps({ ...full, language }).length, 106)
  const { history } = rules(full)
  assert(history.constantinople.includes(1283) && !history.petersburg.includes(1283))
  assert(!history.london.includes(3855) && history.shanghai.includes(3855))
  for (const update of [
    { language: "../oops" },
    { options: ["jit"] },
    { choices: { memory: "../oops" } },
    { fork: "madeup" },
    { disable: [3855], enable: [3855] },
    { disable: [4844] },
  ])
    assert.throws(() => makeSteps({ ...mini, ...update }))
  assert.throws(() => rules({ ...full, disable: [4844] }), /requires/)
})

test("edits invalidate the right requests and preserve unrelated records", async () => {
  const rows = async (product) => previewSteps({ ...settings, product })
  const base = await rows(mini)
  assert(base.every((x) => x.status === "reuse"))
  for (const [update, hits] of [
    [{ language: "python" }, 17],
    [{ architecture: "guillotine" }, 21],
    [{ choices: { memory: "paged" } }, 21],
    [{ disable: [3855] }, 24],
  ]) {
    const result = await rows({ ...mini, ...update })
    assert.equal(result.filter((s, i) => s.stepKey === base[i].stepKey).length, hits)
  }
  const changed = await rows({ ...mini, choices: { arithmetic: "limbs" } })
  assert.deepEqual(
    changed.filter((x) => x.status !== "reuse").map((x) => x.id),
    ["arithmetic-doc", "arithmetic-test", "arithmetic", "integration"],
  )
  assert(changed.find((x) => x.id === "arithmetic").request.prompt.includes("Four limbs"))
  assert.equal(changed.at(-1).status, "pending")
})

test("fail closed for wrong manifest digest, corrupted bytes, missing answers or dirty workspace", async (t) => {
  const root = scratch(t),
    copy = join(root, "records")
  cpSync(seedDir, copy, { recursive: true })
  assert.throws(() => verifySeedDir(copy, "0".repeat(64)))
  const blob = join(copy, "blobs", readdirSync(join(copy, "blobs"))[0])
  writeFileSync(blob, "tampered")
  assert.throws(() => verifySeedDir(copy, expectedSeedDigest))
  await assert.rejects(
    runFactory({ ...settings, product: mini, seedDir: copy, outDir: join(root, "bad") }),
    /Tampered seed blob/,
  )
  const outDir = join(root, "attempt")
  const product = { ...mini, choices: { arithmetic: "limbs" } }
  await assert.rejects(runFactory({ ...settings, product, outDir }), /No verified record/)
  await assert.rejects(runFactory({ ...settings, product: mini, outDir }), /EEXIST/)
})

test("bounded local author protocol records a miss and replays with no author process", async (t) => {
  const root = scratch(t),
    agent = join(root, "probe"),
    outDir = join(root, "first")
  // Test double verifies the transport only. Never run or count its output as a VM.
  writeFileSync(
    agent,
    `#!/usr/bin/env node
import { readFileSync } from "node:fs"
const { id, model, stepKey } = JSON.parse(readFileSync(0, "utf8"))
console.log("// transport " + JSON.stringify({ id, model, stepKey }))
`,
    { mode: 0o700 },
  )
  const author = authorSettings({ agent, model: "transport-double", limit: 8, jobs: 2 })
  const rows = await previewSteps({ ...settings, product: mini, author })
  const packet = rows.find((row) => row.id === "contracts").request
  assert.equal(packet.model, "transport-double")
  assert.ok(packet.stepKey)
  const writeSeedDir = join(root, "records")
  cpSync(seedDir, writeSeedDir, { recursive: true })
  const run = await runFactory({ ...settings, product: mini, outDir, mode: "record", author, writeSeedDir })
  assert.equal(run.artifactStore, "filesystem")
  assert.equal(run.seedStore, "memory")
  assert.equal(run.misses, 8)
  assert.equal(author.remaining, 0)
  const contract = readFileSync(join(outDir, "workspace", packet.path), "utf8").trim()
  const expected = { id: "contracts", model: packet.model, stepKey: packet.stepKey }
  assert.equal(contract, "// transport " + JSON.stringify(expected))
  rmSync(agent)
  const replay = await runFactory({
    product: mini,
    outDir: join(root, "second"),
    seedDir: writeSeedDir,
    expectedSeedDigest: readSeedManifest(writeSeedDir).digest,
    author: { identity: author.identity },
  })
  assert.equal(replay.hits, 25)
  assert.deepEqual(replay.files, run.files)
  await assert.rejects(
    runFactory({ ...settings, author, mode: "record", product: mini, outDir: join(root, "fail") }),
    /limit reached/,
  )
})

test("state gate withholds oracle and rejects missing, corrupt and malformed results", (t) => {
  const fixtures = join(scratch(t), "suite.json")
  const hash = "0x" + "ab".repeat(32),
    logs = "0x" + "ff".repeat(32)
  const bytes = JSON.stringify({
    one: {
      env: {},
      pre: {},
      transaction: {},
      post: { Cancun: [{ hash, logs, indexes: { gas: 0, value: 0, data: 0 } }] },
    },
  })
  writeFileSync(fixtures, bytes)
  assert.throws(() => states(full, {}))
  assert.throws(() => states(full, { fixtures, digest: "0".repeat(64) }))
  const rows = states(full, { fixtures, digest: sha256(bytes) })
  assert(!JSON.stringify(rows[0].input).includes(hash))
  compareStates(rows, JSON.stringify(rows[0].expect))
  for (const value of ["", "{}", JSON.stringify({ ...rows[0].expect, stateRoot: logs })])
    assert.throws(() => compareStates(rows, value))
  assert.throws(() => compare(properties(mini), "{}"))
})

test("glacier fixture forks map to their ordered activation names", (t) => {
  const fixtures = join(scratch(t), "suite.json")
  const hash = "0x" + "ab".repeat(32)
  const load = (fork, product) => {
    const cases = [{ hash, logs: hash, indexes: { gas: 0, value: 0, data: 0 } }]
    const bytes = JSON.stringify({ one: { env: {}, pre: {}, transaction: {}, post: { [fork]: cases } } })
    writeFileSync(fixtures, bytes)
    return states(product, { fixtures, digest: sha256(bytes) })
  }
  for (const fork of ["MuirGlacier", "ArrowGlacier", "GrayGlacier"])
    assert.equal(load(fork, full)[0].input.fork, fork)
  assert.throws(() => load("ArrowGlacier", { ...full, fork: "berlin" }), /Unsupported fixture fork/)
  assert.throws(() => load("Amsterdam", full), /Unsupported fixture fork/)
})

test("ten actual kernels compile and agree including gas, traces, jumps, page crossings and errors", async (t) => {
  const root = scratch(t),
    keys = new Set()
  let reference
  const variants = []
  for (const architecture of ["mini", "guillotine"])
    for (const language of ["javascript", "python", "rust"])
      for (const paged of language === "rust" ? [false] : [false, true]) {
        const product = { ...mini, language, architecture, choices: paged ? { memory: "paged" } : {} }
        const name = [architecture, language, paged ? "pages" : "linear"].join("-")
        variants.push({ product, name })
      }
  // Distinct stores, directories and compilers. Bound concurrent child processes on small runners.
  const queue = [...variants]
  async function worker() {
    while (queue.length) {
      const { product, name } = queue.shift()
      const { language } = product
      const run = await runFactory({ ...settings, product, outDir: join(root, name) })
      assert.equal(run.hits, 25)
      assert.equal(run.journaledEvidenceCount, 25)
      run.steps.forEach((s) => keys.add(s.stepKey))
      const ci = await verify(product, run)
      assert(ci.passed && ci.checks.properties >= 298 && ci.checks.vectors >= 32)
      const rows = properties(product)
      const results = compare(
        rows,
        await execute(
          run.workDir,
          adapter(language).run,
          rows.map((x) => JSON.stringify(x.input) + "\n").join(""),
        ),
      )
      reference ??= results
      assert.deepEqual(results, reference)
      t.diagnostic(
        name + " replay " + Math.round(run.elapsedMs) + "ms checks " + Math.round(ci.elapsedMs) + "ms",
      )
      if (name === "mini-rust-linear") {
        // Even with parallel authorship a mismatched port must be caught at the join.
        const path = join(run.workDir, "src/dispatch.rs")
        writeFileSync(path, readFileSync(path, "utf8").replace("pub fn run(", "pub fn different("))
        await assert.rejects(execute(run.workDir, adapter(language).compile), /cargo failed/)
      }
      if (name === "mini-javascript-linear") {
        const mutated = join(run.workDir, "src/arithmetic.mjs")
        writeFileSync(mutated, readFileSync(mutated, "utf8").replace("v = a+b", "v = a-b"))
        await assert.rejects(verify(product, run), /Changed input/)
        const output = await execute(
          run.workDir,
          adapter(language).run,
          rows.map((x) => JSON.stringify(x.input) + "\n").join(""),
        )
        assert.throws(() => compare(rows, output), /stack/)
      }
    }
  }
  const results = await Promise.allSettled([worker(), worker(), worker()])
  for (const r of results) if (r.status === "rejected") throw r.reason
  assert.deepEqual(keys, new Set(Object.keys(readSeedManifest(seedDir).manifest.entries)))
})

test("Rust packets are available together, with only the shared contract as source input", async (t) => {
  const product = { ...mini, language: "rust" }
  const cold = await previewSteps({
    product,
    seedDir: scratch(t),
    expectedSeedDigest: null,
    author: settings.author,
  })
  assert.equal(cold.filter((r) => r.status === "render").length, 18)
  const packets = cold.filter((r) => r.status === "author")
  assert.equal(packets.length, 7)
  for (const row of packets) {
    assert.deepEqual(row.reads, ["src/contracts.rs", "docs/" + row.id + ".md", "test/" + row.id + ".json"])
    assert(row.request.prompt.includes("pub type Handler"))
  }
  const rows = async (p) => previewSteps({ ...settings, product: p })
  const before = await rows(product)
  const after = await rows({ ...product, architecture: "guillotine" })
  assert.deepEqual(
    after.filter((r, i) => r.stepKey !== before[i].stepKey).map((r) => r.id),
    ["dispatch-doc", "dispatch-test", "dispatch"],
  )
  const change = await rows({ ...product, choices: { arithmetic: "limbs" } })
  assert.deepEqual(
    change.filter((r) => r.status === "author").map((r) => r.id),
    ["arithmetic"],
  )
  assert.equal(change.at(-1).status, "reuse")
  assert.equal(change.at(-1).stepKey, before.at(-1).stepKey)
  const complete = makeSteps(full)
  assert.equal(complete.find((s) => s.id === "contracts").fixed, undefined)
  assert(complete.at(-1).dependsOn.includes("dispatch"))
})

test("Smithers starts all seven Rust authors before any one must return", async (t) => {
  const root = scratch(t)
  const agent = join(root, "rendezvous.mjs")
  // No clocks in the assertion. Each local probe waits for all seven readiness markers.
  writeFileSync(
    agent,
    `#!/usr/bin/env node
import fs from 'node:fs'
const root=import.meta.dirname
let input=''
for await (const chunk of process.stdin) input+=chunk
const req=JSON.parse(input)
fs.writeFileSync(root+'/'+req.id+'.ready','')
let attempts=0
const wait=setInterval(()=>{
  if(fs.readdirSync(root).filter(x=>x.endsWith('.ready')).length===7){
    clearInterval(wait)
    console.log('// concurrency probe only')
  }else if(++attempts>500)process.exit(1)
},25)
`,
    { mode: 0o700 },
  )
  const author = authorSettings({ agent, limit: 7, jobs: 7, model: "concurrency-probe" })
  const result = await runFactory({
    product: { ...mini, language: "rust" },
    mode: "record",
    seedDir: join(root, "empty"),
    expectedSeedDigest: null,
    outDir: join(root, "attempt"),
    author,
  })
  assert.equal(result.hits, 0)
  assert.equal(author.remaining, 0)
  assert.equal(result.steps.filter((r) => r.model === "concurrency-probe").length, 7)
})

test("a late conflicting cache result rolls back the entire incoming batch", async (t) => {
  const rt = ManagedRuntime.make(openStoreLayer(scratch(t)))
  const [first, last] = Object.values(readSeedManifest(seedDir).manifest.entries)
  try {
    await rt.runPromise(
      Effect.gen(function* () {
        const cache = yield* CacheStore.CacheStore
        yield* cache.put({
          keyDigest: last.stepKey,
          result: { conflicting: true },
          meta: last.meta,
          recordedRunId: last.recordedRunId,
          recordedEventSeq: last.recordedEventSeq,
          createdAtMs: last.createdAtMs,
        })
      }),
    )
    const selected = new Set([first.stepKey, last.stepKey])
    await assert.rejects(rt.runPromise(hydrateSeed(seedDir, expectedSeedDigest, selected)), /conflict/i)
    assert.equal(await rt.runPromise(lookupCache(first.stepKey)), null)
    assert.deepEqual({ ...(await rt.runPromise(lookupCache(last.stepKey))).result }, { conflicting: true })
  } finally {
    await rt.dispose()
  }
})

test("complete Rust contracts compile and expose every test lane without source dependencies", async (t) => {
  const root = scratch(t)
  for (const [product, count] of [
    [stateProfile, 23],
    [{ ...full, language: "rust" }, 34],
    [{ ...direct, language: "rust" }, 28],
  ]) {
    const steps = planFor(product).steps
    const rows = await previewSteps({
      product,
      seedDir: join(root, "no-seed"),
      expectedSeedDigest: null,
      author: settings.author,
    })
    assert.equal(rows.filter((x) => x.status === "author").length, count)
    assert.equal(rows.filter((x) => x.status === "pending").length, count)
    const header = steps.find((s) => s.id === "contracts").fixed
    for (const row of rows.filter((r) => r.status === "author")) {
      assert(row.id.endsWith("-test"))
      const id = row.id.slice(0, -5)
      if (id !== "integration") assert(header.includes("pub " + id + ":"))
      assert.deepEqual(steps.find((s) => s.id === id).dependsOn, ["contracts", id + "-doc", id + "-test"])
      assert.deepEqual(row.reads, ["src/contracts.rs", "docs/" + id + ".md"])
    }
  }
  const steps = makeSteps(stateProfile)
  for (const id of ["contracts-test", "contracts"]) {
    const step = steps.find((s) => s.id === id)
    mkdirSync(join(root, step.path.split("/")[0]), { recursive: true })
    writeFileSync(join(root, step.path), step.fixed)
  }
  await execute(root, ["rustc", "--edition=2021", "--test", "tests/test_contracts.rs", "-o", "ports"])
  assert.match(await execute(root, ["./ports"]), /2 passed/)
})

test("state batches cover exact directory contents, overlap and reject omissions", async (t) => {
  const root = scratch(t)
  const hash = "0x" + "21".repeat(32),
    logs = "0x" + "4e".repeat(32)
  const fixture = (fork, n) =>
    JSON.stringify({
      a: {
        env: {},
        pre: {},
        transaction: {},
        post: {
          [fork]: Array.from({ length: n }, (_, data) => ({
            hash,
            logs,
            indexes: { gas: 0, value: 0, data },
          })),
        },
      },
    })
  writeFileSync(join(root, "a.json"), fixture("TangerineWhistle", 251))
  writeFileSync(join(root, "b.json"), fixture("SpuriousDragon", 262))
  const index = inspectInventory(root)
  assert.equal(index.count, 513)
  const flags = { fixtures: root, digest: index.digest, "state-jobs": 2, "expect-cases": index.count }
  const suite = stateSuite(stateProfile, flags)
  let active = 0,
    peak = 0
  // A protocol double tests only scheduling and rejection. It is never scored as execution.
  const probe = async (input) => {
    assert(!input.includes(hash) && !input.includes(logs))
    peak = Math.max(peak, ++active)
    await new Promise((resolve) => setImmediate(resolve))
    active--
    return input
      .trim()
      .split("\n")
      .map(() => JSON.stringify({ stateRoot: hash, logsHash: logs, exception: null }))
      .join("\n")
  }
  const stats = await runStateSuite(suite, probe)
  assert.equal(peak, 2)
  assert.equal(stats.batches, 3)
  assert.deepEqual(stats.byFork, index.byFork)
  await assert.rejects(
    runStateSuite(suite, async () => ""),
    /state results/,
  )
  await assert.rejects(runStateSuite({ ...suite, expected: 514 }, probe), /case count/)
  assert.throws(() => stateSuite(stateProfile, { ...flags, "expect-cases": undefined }), /case count/)
  assert.throws(() => stateSuite(mini, flags), /complete product/)
  writeFileSync(join(root, "b.json"), fixture("Amsterdam", 262))
  assert.throws(() => stateSuite(stateProfile, flags), /inventory mismatch/)
  await assert.rejects(runStateSuite(suite, probe), /digest mismatch/)
  const latest = stateSuite(stateProfile, { ...flags, digest: inspectInventory(root).digest })
  await assert.rejects(runStateSuite(latest, probe), /Unsupported fixture fork/)
})

test("a missed CI deadline leaves a failed report after all checks", async (t) => {
  const outDir = scratch(t)
  const run = await runFactory({ ...settings, product: mini, outDir })
  await assert.rejects(verify(mini, run, { startMs: 0, "max-ms": 1 }), /exceeded the time budget/)
  const ci = JSON.parse(readFileSync(join(outDir, "ci-report.json")))
  assert(!ci.passed && ci.totalMs >= ci.maxMs && ci.checks.properties >= 298)
})
