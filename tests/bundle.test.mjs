import { test } from "node:test"
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, rmSync } from "node:fs"
import { join, resolve } from "node:path"
import { currentBundle } from "../factory/bundle.mjs"

test("the compiled host reads live product choices and cannot run stale logic", (t) => {
  assert(currentBundle(), "Run bun run compile before testing the bundled host")
  const cli = (...args) =>
    execFileSync(process.execPath, ["factory.mjs", ...args], { encoding: "utf8", stdio: "pipe" })
  const state = ["--product", "products/rust-state.json"]
  assert.match(cli("plan", ...state), /reuse: 50, author: 23/)
  assert.match(cli("plan", ...state, "--choice", "arithmetic=limbs"), /author\s+arithmetic-test/)
  assert.throws(() => cli("ci", ...state, "--tests-only"), /cannot verify a VM/)
  mkdirSync(".vibe", { recursive: true })
  const dir = mkdtempSync(resolve(".vibe", "host-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  for (const entry of [
    "factory",
    "dist",
    "library",
    "bun.lock",
    "compile.mjs",
    "package.json",
    "Guillotine.vibe",
    "tsconfig.json",
    "agent.json",
  ])
    cpSync(entry, join(dir, entry), { recursive: true })
  assert(currentBundle(dir))
  rmSync(join(dir, "dist/runtime.json"))
  assert.equal(currentBundle(dir), false)
  cpSync("dist/runtime.json", join(dir, "dist/runtime.json"))
  assert(currentBundle(dir))
  appendFileSync(join(dir, "factory/notes.txt"), "ignored by the source fingerprint\n")
  assert.equal(currentBundle(dir), true)
  appendFileSync(join(dir, "factory/ci.mjs"), "\n")
  assert.equal(currentBundle(dir), false)
  cpSync("factory/ci.mjs", join(dir, "factory/ci.mjs"))
  appendFileSync(join(dir, "dist/runtime.mjs"), "\n")
  assert.equal(currentBundle(dir), false)
  appendFileSync(join(dir, "Guillotine.vibe"), "\n")
  assert.throws(() => currentBundle(dir), /bun run compile/)
})
