import { test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import mini from "../products/mini.json" with { type: "json" }

const cli = (...args) =>
  spawnSync(process.execPath, ["factory.mjs", ...args], { encoding: "utf8", timeout: 30000 })
const scratch = (t) => {
  mkdirSync(".vibe", { recursive: true })
  const path = mkdtempSync(resolve(".vibe", "cli-"))
  t.after(() => rmSync(path, { force: true, recursive: true }))
  return path
}

test("a failed recording keeps finished answers resumable", (t) => {
  const root = scratch(t)
  const agent = join(root, "probe.mjs")
  // Transport double only. It logs each invocation and never produces a VM.
  writeFileSync(
    agent,
    `#!/usr/bin/env node
import fs from 'node:fs'
let input=''
for await (const chunk of process.stdin) input+=chunk
const { id } = JSON.parse(input)
fs.appendFileSync(import.meta.dirname+'/calls',id+'\\n')
if (id !== 'contracts') await new Promise(resolve=>setTimeout(resolve,100))
console.log('// transport '+id)
`,
    { mode: 0o700 },
  )
  const calls = () => readFileSync(join(root, "calls"), "utf8").trim().split("\n")
  const record = (...args) => cli("record", "--agent", agent, "--model", "transport-double", ...args)
  const first = record("--limit", "3", "--out", join(root, "first"))
  assert.equal(first.status, 1)
  assert.match(first.stderr, /Agent call limit reached/)
  assert.equal(calls().length, 3)
  const records = join(root, "first", "records")
  assert.equal(JSON.parse(readFileSync(records + ".identity.json", "utf8")).provider, "agent-cli")
  assert.match(cli("plan", "--records", records + "/").stdout, /author\s+/)
  const retry = record("--limit", "5", "--records", records + "/", "--out", join(root, "second"))
  assert.equal(retry.status, 0, retry.stderr)
  assert.match(retry.stdout, /20 reused 5 new/)
  assert.equal(calls().length, 8)
  assert.equal(new Set(calls()).size, 8)
})

test("an invalid CI time budget is rejected before any work", (t) => {
  const outDir = join(scratch(t), "run")
  for (const value of ["0", "-1", "1.5", "10m", ""]) {
    const result = cli("ci", "--max-ms=" + value, "--records", join(outDir, "missing"), "--out", outDir)
    assert.equal(result.status, 1)
    assert.match(result.stderr, /Use a positive --max-ms/)
    assert.equal(existsSync(outDir), false, "Created a run for " + value)
  }
})

test("an empty choice clears product choices and a named choice merges by lane", (t) => {
  const product = join(scratch(t), "product.json")
  writeFileSync(product, JSON.stringify({ ...mini, choices: { arithmetic: "limbs" } }))
  const plan = (...args) => {
    const result = cli("plan", ...args)
    assert.equal(result.status, 0, result.stderr)
    return result.stdout
  }
  assert.match(plan("--product", product), /author\s+arithmetic\s/)
  assert.equal(plan("--product", product, "--choice="), plan())
  assert.match(plan("--product", product, "--choice", "memory=paged"), /author\s+arithmetic\s/)
})

test("repeated choices have the same effect as a comma-separated list", () => {
  const combined = cli("plan", "--choice", "arithmetic=limbs,memory=paged")
  const repeated = cli("plan", "--choice", "arithmetic=limbs", "--choice", "memory=paged")
  assert.equal(combined.status, 0, combined.stderr)
  assert.equal(repeated.status, 0, repeated.stderr)
  assert.match(combined.stdout, /author\s+arithmetic\s+/)
  assert.equal(repeated.stdout, combined.stdout)
})
