import { Effect, Layer } from "effect"
import { FlowEngine } from "@smthrs/engine"
import { Interpreter } from "@smthrs/flow"
import { randomUUID } from "node:crypto"
import { execFile } from "node:child_process"
import { readFileSync, writeFileSync, readdirSync } from "node:fs"
import { join } from "node:path"
import { homedir } from "node:os"
import assert from "node:assert/strict"
import { verification, FACTORY_VERSION } from "../dist/Guillotine.js"
import { freshFlowMemoryLayer } from "./engine.mjs"
import { sha256 } from "./cache.mjs"
import { adapter } from "./prompts.mjs"
import { stateSuite, runStateSuite } from "./suite.mjs"
import { compare, vectors, properties } from "./checks.mjs"

export function execute(cwd, [command, ...args], input = "") {
  return new Promise((ok, fail) => {
    const env = {
      PATH: process.env.PATH,
      HOME: cwd,
      PYTHONPATH: join(cwd, "src"),
      GOTOOLCHAIN: "local",
      GOPROXY: "off",
      CARGO_NET_OFFLINE: "true",
      // Cargo commonly resolves through a rustup shim. Keep build HOME and Cargo state isolated.
      ...(["cargo", "rustc"].includes(command) ? { RUSTUP_HOME: process.env.RUSTUP_HOME ?? join(homedir(), ".rustup") } : {}),
    }
    const p = execFile(
      command,
      args,
      { cwd, env, timeout: 120000, killSignal: "SIGKILL", maxBuffer: 32 * 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err)
          fail(Error(command + " failed (" + err.code + ") " + stderr.slice(-500) + " " + stdout.slice(-300)))
        else ok(stdout)
      },
    )
    p.stdin.on("error", (err) => {
      if (err.code !== "EPIPE") fail(err)
    })
    p.stdin.end(input)
  })
}

function glue(language, cwd, files) {
  const put = (file, data) => writeFileSync(join(cwd, file), data, { flag: "wx" })
  if (language === "go") put("go.mod", "module vm\n\ngo 1.24\n")
  if (language === "rust")
    put(
      "Cargo.toml",
      '[package]\nname="vm"\nversion="0.1.0"\nedition="2021"\n[[bin]]\nname="vm"\npath="src/integration.rs"\n',
    )
  if (language === "zig") {
    put("main.zig", 'pub const main = @import("src/integration.zig").main;\n')
    put(
      "all_tests.zig",
      files
        .filter((f) => f.startsWith("test/"))
        .map((f) => 'test { _ = @import("' + f + '"); }\n')
        .join(""),
    )
  }
}
const lines = (rows) => rows.map((r) => JSON.stringify(r.input) + "\n").join("")
export async function verify(product, report, flags = {}) {
  assert(!report.testsOnly, "Tests-only preparation cannot verify a VM")
  const start = performance.now(),
    { workDir: cwd, files } = report,
    commands = adapter(product.language)
  const audit = () => {
    for (const [f, hash] of Object.entries(files))
      assert.equal(sha256(readFileSync(join(cwd, f))), hash, "Changed input " + f)
  }
  audit()
  const complete = product.scope === "complete"
  const suite = complete ? stateSuite(product, flags) : null
  let kernelCases
  const checks = {},
    timings = {},
    caseRows = properties(product)
  const jobs = {
    compile: async () => {
      glue(product.language, cwd, Object.keys(files))
      await execute(cwd, commands.compile)
      return "passed"
    },
    properties: async () => {
      const answer = await execute(cwd, commands.run, lines(caseRows))
      compare(caseRows, answer)
      return caseRows.length
    },
    determinism: async () => {
      const input = lines(caseRows.slice(0, 38))
      const outputs = await Promise.all([
        execute(cwd, commands.run, input),
        execute(cwd, commands.run, input),
      ])
      assert.equal(outputs[0], outputs[1])
      compare(caseRows.slice(0, 38), outputs[0])
      return 38
    },
  }
  if (complete) {
    jobs.unit = async () => {
      await execute(cwd, commands.unit)
      return "command passed"
    }
    jobs.state = async () => {
      return runStateSuite(suite, (input) => execute(cwd, commands.state, input))
    }
  } else
    jobs.vectors = async () => {
      compare(kernelCases, await execute(cwd, commands.run, lines(kernelCases)))
      return kernelCases.length
    }
  const plan = verification(Object.keys(jobs).slice(1), Object.keys(files))
  const layers = Object.entries(plan.actions).map(([id, action]) =>
    action.toLayer(
      () =>
        Effect.tryPromise({
          try: async () => {
            const t = performance.now()
            checks[id] = await jobs[id]()
            timings[id] = performance.now() - t
            return id
          },
          catch: (e) => id + " " + String(e.message || e),
        }),
      { implementationVersion: FACTORY_VERSION },
    ),
  )
  const boundary = Layer.succeed(FlowEngine.SnapshotBoundary, {
    snapshot: () => Effect.sync(() => readdirSync(cwd, { recursive: true })),
    restore: () => Effect.die("CI must be rerun in a clean workspace"),
    diff: (before) =>
      Effect.sync(() => readdirSync(cwd, { recursive: true }).filter((f) => !before.includes(f))),
  })
  const runtime = Layer.mergeAll(
    Interpreter.layer(plan.flow, { callbackIdentity: "stable" }),
    boundary,
    ...layers,
  ).pipe(Layer.provideMerge(freshFlowMemoryLayer()))
  const executionId = randomUUID()
  const result = {
    executionId,
    build: report.executionId,
    checks,
    timings,
    passed: false,
    fixtureDigest: flags.digest,
  }
  try {
    if (!complete) kernelCases = vectors(cwd, files)
    await Effect.runPromise(plan.flow.execute({}, { executionId }).pipe(Effect.provide(runtime)))
    assert.deepEqual(Object.keys(checks).sort(), Object.keys(jobs).sort())
    audit()
    // CLI start includes module loading, Smithers replay, fixture indexing and every check.
    result.totalMs = performance.now() - (flags.startMs ?? start)
    if (flags["max-ms"] !== undefined) {
      result.maxMs = Number(flags["max-ms"])
      assert(Number.isSafeInteger(result.maxMs) && result.maxMs > 0, "Use a positive --max-ms")
      assert(result.totalMs < result.maxMs, "Build and CI exceeded the time budget")
    }
    result.passed = true
    return result
  } finally {
    result.elapsedMs = performance.now() - start
    writeFileSync(join(cwd, "..", "ci-report.json"), JSON.stringify(result, null, 2) + "\n")
  }
}
