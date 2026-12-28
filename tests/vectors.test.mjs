import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { compare, vectors } from "../factory/vectors.mjs"

function workspace(t) {
  const cwd = mkdtempSync(join(tmpdir(), "kernel-vectors-"))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  mkdirSync(join(cwd, "test"))
  return cwd
}

test("each kernel test brief supplies executable vectors", (t) => {
  const cwd = workspace(t)
  const files = {}
  for (const name of readdirSync("prompts/kernel").filter((name) => name.endsWith(".md"))) {
    const brief = readFileSync(join("prompts/kernel", name), "utf8")
    const file = "test/" + name.slice(0, -3) + ".json"
    writeFileSync(join(cwd, file), brief.match(/```json\n([\s\S]*?)\n```/)[1])
    files[file] = true
  }
  assert(vectors(cwd, files).length >= 32)
})

test("a passing summary cannot replace cases or VM results", (t) => {
  const cwd = workspace(t)
  assert.throws(() => vectors(cwd, {}), /Missing kernel vector files/)
  const file = "test/contracts.json"
  function load(rows) {
    writeFileSync(join(cwd, file), JSON.stringify(rows))
    return vectors(cwd, { [file]: true })
  }
  const input = { code: "00", gas: 7 }
  const expect = { status: "ok", gas: 7 }
  const summary = { passed: 1 }
  assert.throws(() => load([]), /Missing cases/)
  assert.throws(() => load([summary]), /Invalid VM input in test\/contracts.json case 0/)
  assert.throws(() => load([{ input, expect: summary }]), /Missing expected status or gas/)
  const rows = load([{ input, expect }])
  assert.throws(() => compare(rows, JSON.stringify(summary)), /status/)
  assert.throws(() => compare(rows, JSON.stringify({ ...expect, gas: 6 })), /gas/)
  assert.deepEqual(compare(rows, JSON.stringify(expect)), [expect])
})
