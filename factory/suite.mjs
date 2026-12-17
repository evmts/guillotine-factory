import assert from "node:assert/strict"
import { lstatSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { availableParallelism } from "node:os"
import { sha256 } from "./cache.mjs"
import { states, compareStates } from "./checks.mjs"

// A directory digest commits to the exact sorted set of relative names and raw file hashes.
// The address of a single fixture remains its original SHA-256.
export function inventory(root) {
  assert(root, "Provide --fixtures FILE or a state_tests directory")
  const st = lstatSync(root)
  const files = []
  function visit(relative) {
    for (const name of readdirSync(join(root, relative)).sort()) {
      const path = relative ? relative + "/" + name : name
      const file = join(root, path)
      const status = lstatSync(file)
      if (status.isDirectory()) visit(path)
      else {
        assert(status.isFile() && path.endsWith(".json"), "Unexpected state fixture entry " + path)
        files.push({ path, digest: sha256(readFileSync(file)) })
      }
    }
  }
  if (st.isFile()) {
    const digest = sha256(readFileSync(root))
    return { digest, files: [{ path: "", digest }] }
  }
  assert(st.isDirectory(), "Expected a regular fixture or directory")
  visit("")
  assert(files.length, "Empty fixture directory")
  return { digest: sha256(JSON.stringify(files)), files }
}

export function stateSuite(product, flags) {
  const { fixtures, digest } = flags
  assert(product.scope === "complete", "State tests require a complete product")
  assert(/^[0-9a-f]{64}$/.test(digest), "Require an independent --digest SHA256")
  const index = inventory(fixtures)
  assert.equal(index.digest, digest, "Fixture inventory mismatch")
  const workers = Number(flags["state-jobs"] ?? Math.min(availableParallelism(), 4))
  assert(Number.isSafeInteger(workers) && workers > 0 && workers <= 32, "Use --state-jobs 1..32")
  const expected = flags["expect-cases"] !== undefined ? Number(flags["expect-cases"]) : null
  if (expected !== null)
    assert(Number.isSafeInteger(expected) && expected > 0, "Use a positive --expect-cases")
  if (index.files[0].path) assert(expected !== null, "Pin the directory case count with --expect-cases")
  function* batches() {
    let batch = [],
      size = 0
    for (const { path, digest } of index.files) {
      const file = path ? join(fixtures, path) : fixtures
      assert(lstatSync(file).isFile(), "Invalid fixture file")
      // Recheck the captured digest before use. Keep one parsed file plus bounded batches.
      const rows = states(product, { fixtures: file, digest })
      for (const [i, row] of rows.entries()) {
        const line = JSON.stringify(row.input) + "\n"
        const bytes = Buffer.byteLength(line)
        if (batch.length && (size + bytes > 8 * 1024 * 1024 || batch.length === 256)) {
          yield batch
          batch = []
          size = 0
        }
        batch.push({
          line,
          expect: row.expect,
          fork: row.input.fork,
          location: (path || "fixture") + "#" + i,
        })
        size += bytes
      }
    }
    if (batch.length) yield batch
  }
  return { files: index.files.length, digest, workers, expected, batches }
}

export async function runStateSuite(suite, executeBatch) {
  const iterator = suite.batches()
  const start = performance.now()
  let count = 0,
    batches = 0,
    failed = false
  const byFork = Object.create(null)
  async function worker() {
    while (!failed) {
      try {
        const { value: rows, done } = iterator.next()
        if (done) return
        const output = await executeBatch(rows.map((r) => r.line).join(""))
        compareStates(rows, output)
        for (const { fork } of rows) byFork[fork] = (byFork[fork] ?? 0) + 1
        count += rows.length
        batches++
      } catch (error) {
        failed = true
        throw error
      }
    }
  }
  const settled = await Promise.allSettled(Array.from({ length: suite.workers }, worker))
  const failure = settled.find((r) => r.status === "rejected")
  if (failure) throw failure.reason
  assert(count > 0, "No executed state cases")
  if (suite.expected !== null) assert.equal(count, suite.expected, "Wrong state case count")
  const elapsedMs = performance.now() - start
  return {
    files: suite.files,
    digest: suite.digest,
    count,
    byFork,
    batches,
    workers: suite.workers,
    elapsedMs,
    casesPerSecond: (count * 1000) / elapsedMs,
  }
}

// Count the actual post-state entries without assuming all forks are supported.
export function inspectInventory(root) {
  const { files, digest } = inventory(root)
  let count = 0
  const byFork = Object.create(null)
  for (const file of files) {
    const bytes = readFileSync(file.path ? join(root, file.path) : root)
    assert.equal(sha256(bytes), file.digest, "Fixture changed during inspection")
    const cases = Object.values(JSON.parse(bytes))
    assert(cases.length, "Empty fixture")
    for (const { post } of cases) {
      assert(post && Object.keys(post).length, "Missing post states")
      for (const [fork, rows] of Object.entries(post)) {
        assert(Array.isArray(rows) && rows.length, "Empty fork")
        byFork[fork] = (byFork[fork] ?? 0) + rows.length
        count += rows.length
      }
    }
  }
  return { files: files.length, digest, count, byFork }
}
