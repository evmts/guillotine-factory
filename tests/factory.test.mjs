import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync, writeFileSync, readdirSync, mkdtempSync, cpSync, mkdirSync, rmSync } from "node:fs"
import { join, resolve } from "node:path"
import { planFor, previewSteps, runFactory } from "../factory/engine.mjs"
import { authorSettings, makeSteps, rules, proposals, adapter } from "../factory/prompts.mjs"
import { readSeedManifest, sha256, verifySeedDir } from "../factory/cache.mjs"
import { compare, compareStates, states, properties } from "../factory/checks.mjs"
import { verify, execute } from "../factory/ci.mjs"
import mini from "../products/mini.json" with { type: "json" }
import full from "../products/guillotine.json" with { type: "json" }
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
    "#!/usr/bin/env node\nlet input=''\nfor await(const c of process.stdin) input+=c\nconsole.log('// transport '+JSON.parse(input).id)\n",
    { mode: 0o700 },
  )
  const author = authorSettings({ agent, model: "transport-double", limit: 8, jobs: 2 })
  const writeSeedDir = join(root, "records")
  cpSync(seedDir, writeSeedDir, { recursive: true })
  const run = await runFactory({ ...settings, product: mini, outDir, mode: "record", author, writeSeedDir })
  assert.equal(run.misses, 8)
  assert.equal(author.remaining, 0)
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

test("eight actual kernels compile and agree including gas, traces, jumps, page crossings and errors", async (t) => {
  const root = scratch(t),
    keys = new Set()
  let reference
  for (const architecture of ["mini", "guillotine"])
    for (const language of ["javascript", "python"])
      for (const paged of [false, true]) {
        const product = { ...mini, language, architecture, choices: paged ? { memory: "paged" } : {} }
        const name = [architecture, language, paged ? "pages" : "linear"].join("-")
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
  assert.deepEqual(keys, new Set(Object.keys(readSeedManifest(seedDir).manifest.entries)))
})
