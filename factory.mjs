import { parseArgs } from "node:util"
import { readFileSync, writeFileSync, existsSync, mkdirSync, cpSync, mkdtempSync } from "node:fs"
import { join, resolve } from "node:path"
import assert from "node:assert/strict"
import { loadRuntime } from "./factory/bundle.mjs"

const read = (file) => readFileSync(file, "utf8").trim()
const save = (path, x) => writeFileSync(path, JSON.stringify(x, null, 2) + "\n", { mode: 0o600, flag: "wx" })
async function main() {
  const { values: v, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      ...Object.fromEntries(
        "product language fork architecture enable disable options packets answers agent model jobs limit records out fixtures digest state-jobs expect-cases max-ms"
          .split(" ")
          .map((k) => [k, { type: "string" }]),
      ),
      choice: { type: "string", multiple: true },
      reviewed: { type: "boolean" },
      cold: { type: "boolean" },
      "persist-artifacts": { type: "boolean" },
      "tests-only": { type: "boolean" },
    },
  })
  const [cmd] = positionals
  assert(
    positionals.length === 1 && ["plan", "build", "record", "ci", "inventory"].includes(cmd),
    "Usage: node factory.mjs plan|build|record|ci|inventory [--product products/mini.json]",
  )
  if (v["max-ms"] !== undefined) {
    assert(cmd === "ci", "--max-ms is a CI gate")
    const maxMs = Number(v["max-ms"])
    assert(Number.isSafeInteger(maxMs) && maxMs > 0, "Use a positive --max-ms")
  }
  const { previewSteps, runFactory, adapter, authorSettings, verifySeedDir, inspectInventory, verify } =
    await loadRuntime()
  if (cmd === "inventory") {
    console.log(JSON.stringify(inspectInventory(v.fixtures)))
    return
  }
  const product = JSON.parse(read(v.product ?? "products/mini.json"))
  for (const k of ["language", "architecture", "fork"]) if (v[k] !== undefined) product[k] = v[k]
  for (const k of ["enable", "disable", "options"])
    if (v[k] !== undefined)
      product[k] = v[k] ? v[k].split(",").map((x) => (k === "options" ? x : Number(x))) : []
  for (const choice of v.choice ?? []) {
    if (choice === "") {
      product.choices = {}
      continue
    }
    product.choices ??= {}
    for (const pair of choice.split(",")) {
      assert(/^[a-z][a-z0-9_-]*=[a-z][a-z0-9_-]*$/.test(pair), "Use --choice lane=decision")
      const [lane, decision] = pair.split("=")
      product.choices[lane] = decision
    }
  }
  for (const key of ["fixtures", "digest", "expect-cases", "state-jobs"])
    if (v[key] !== undefined)
      assert(cmd === "ci" && product.scope === "complete", "State fixtures require complete CI")
  if (v["tests-only"])
    assert(cmd === "record" || cmd === "build", "Tests-only preparation cannot verify a VM")
  assert(!v.agent || !v.answers, "Choose one author")
  assert(["record", "plan"].includes(cmd) || (!v.agent && !v.answers && !v.cold), "Replay cannot author code")
  assert(!v.packets || cmd === "plan", "Only plan writes packets")
  const parallelKernel = product.scope === "kernel" && adapter(product.language).kernelContract === true
  const author = authorSettings({
    ...v,
    jobs: Number(v.jobs ?? (parallelKernel ? 7 : 4)),
    limit: Number(v.limit ?? 0),
  })
  const defaults = product.scope === "complete" && product.language === "rust" ? "records-state" : "records"
  const seedDir = resolve(v.cold ? ".vibe/unseeded" : (v.records ?? defaults))
  if (v.records && !v.cold && !v.agent && !v.model && existsSync(seedDir + ".identity.json")) {
    const identity = JSON.parse(read(seedDir + ".identity.json"))
    assert(["interactive", "agent-cli"].includes(identity.provider) && Array.isArray(identity.tools))
    if (cmd === "record" && identity.provider === "agent-cli")
      throw Error("Pass the original --agent, --model and --limit to continue CLI authorship")
    author.identity = identity
  }
  const expectedSeedDigest = v.cold ? null : read(seedDir + ".sha256")
  if (v.cold) assert(!existsSync(seedDir))
  else {
    assert(/^[0-9a-f]{64}$/.test(expectedSeedDigest), "Invalid record digest")
    // Plan verifies the same snapshot it previews. Build and CI verify inside hydrateSeed.
    if (cmd === "record") verifySeedDir(seedDir, expectedSeedDigest)
  }
  if (cmd === "plan") {
    const rows = await previewSteps({ product, seedDir, expectedSeedDigest, author, verifyAll: true })
    if (parallelKernel)
      console.log("Shared kernel contract · up to", Math.min(7, author.jobs), "simultaneous author calls")
    if (v.packets) mkdirSync(v.packets, { recursive: false, mode: 0o700 })
    for (const row of rows) {
      console.log(row.status.padEnd(9), row.id.padEnd(21), row.path)
      if (v.packets && row.request) save(join(v.packets, row.id + ".json"), row.request)
    }
    console.log(
      rows.length + " actions",
      Object.fromEntries(
        Object.entries(Object.groupBy(rows, (r) => r.status)).map(([k, a]) => [k, a.length]),
      ),
    )
    return
  }
  assert(!v.records || cmd !== "ci" || v.reviewed, "Review custom code and use --reviewed in isolation")
  mkdirSync(".vibe", { recursive: true })
  const outDir = v.out ? resolve(v.out) : mkdtempSync(resolve(".vibe", "run-"))
  if (v.out) mkdirSync(outDir, { recursive: false, mode: 0o700 })
  const writeSeedDir = cmd === "record" ? join(outDir, "records") : null
  if (writeSeedDir && !v.cold) cpSync(seedDir, writeSeedDir, { recursive: true })
  console.log("Run", outDir)
  const sealRecords = () => {
    const { manifestSha256 } = verifySeedDir(writeSeedDir)
    save(writeSeedDir + ".identity.json", author.identity)
    writeFileSync(writeSeedDir + ".sha256", manifestSha256 + "\n", { flag: "wx" })
  }
  const result = await runFactory({
    product,
    mode: writeSeedDir ? "record" : "replay",
    outDir,
    seedDir,
    expectedSeedDigest,
    writeSeedDir,
    testsOnly: v["tests-only"],
    persistArtifacts: v["persist-artifacts"],
    author,
  }).catch((error) => {
    // A failed run may already have exported verified steps. Preserve the original failure.
    if (writeSeedDir && existsSync(join(writeSeedDir, "manifest.json"))) {
      try {
        sealRecords()
        console.error("Review finished records before retrying with --records", writeSeedDir)
      } catch (cause) {
        console.error("Could not save partial records:", String(cause.message || cause).slice(0, 300))
      }
    }
    throw error
  })
  if (writeSeedDir) {
    sealRecords()
    console.log("Review generated code before CI. Records", writeSeedDir)
  }
  console.log(
    result.testsOnly ? "tests only" : product.architecture,
    product.language,
    product.fork,
    result.hits + " reused",
    result.misses + " new",
    Math.round(result.elapsedMs) + "ms",
    result.journaledEvidenceCount + " receipts",
  )
  if (cmd === "ci") {
    const report = await verify(product, result, { ...v, startMs: 0 })
    console.log(
      report.checks,
      "CI",
      Math.round(report.elapsedMs) + "ms",
      "total",
      Math.round(report.totalMs) + "ms",
    )
  }
}
main().catch((e) => {
  console.error(String(e.message || e).slice(0, 1200))
  process.exitCode = 1
})
