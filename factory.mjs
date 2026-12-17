import { parseArgs } from "node:util"
import { readFileSync, writeFileSync, existsSync, mkdirSync, cpSync, mkdtempSync } from "node:fs"
import { join, resolve } from "node:path"
import assert from "node:assert/strict"
import { previewSteps, runFactory } from "./factory/engine.mjs"
import { adapter, authorSettings } from "./factory/prompts.mjs"
import { verifySeedDir } from "./factory/cache.mjs"

const read = (file) => readFileSync(file, "utf8").trim()
const save = (path, x) => writeFileSync(path, JSON.stringify(x, null, 2) + "\n", { mode: 0o600, flag: "wx" })
async function main() {
  const { values: v, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      ...Object.fromEntries(
        "choice product language fork architecture enable disable options packets answers agent model jobs limit records out fixtures digest"
          .split(" ")
          .map((k) => [k, { type: "string" }]),
      ),
      reviewed: { type: "boolean" },
      cold: { type: "boolean" },
    },
  })
  const [cmd] = positionals
  assert(
    positionals.length === 1 && ["plan", "build", "record", "ci"].includes(cmd),
    "Usage: node factory.mjs plan|build|record|ci [--product products/mini.json]",
  )
  const product = JSON.parse(read(v.product ?? "products/mini.json"))
  for (const k of ["language", "architecture", "fork"]) if (v[k] !== undefined) product[k] = v[k]
  for (const k of ["enable", "disable", "options"])
    if (v[k] !== undefined)
      product[k] = v[k] ? v[k].split(",").map((x) => (k === "options" ? x : Number(x))) : []
  if (v.choice) {
    product.choices = { ...product.choices }
    for (const pair of v.choice.split(",")) {
      assert(/^[a-z][a-z0-9_-]*=[a-z][a-z0-9_-]*$/.test(pair), "Use --choice lane=decision")
      const [lane, decision] = pair.split("=")
      product.choices[lane] = decision
    }
  }
  assert(!v.agent || !v.answers, "Choose one author")
  assert(["record", "plan"].includes(cmd) || (!v.agent && !v.answers && !v.cold), "Replay cannot author code")
  assert(!v.packets || cmd === "plan", "Only plan writes packets")
  const parallelKernel = product.scope === "kernel" && adapter(product.language).kernelContract === true
  const author = authorSettings({
    ...v,
    jobs: Number(v.jobs ?? (parallelKernel ? 7 : 4)),
    limit: Number(v.limit ?? 0),
  })
  if (v.records && !v.agent && !v.model && existsSync(v.records + ".identity.json")) {
    const identity = JSON.parse(read(v.records + ".identity.json"))
    assert(["interactive", "agent-cli"].includes(identity.provider) && Array.isArray(identity.tools))
    if (cmd === "record" && identity.provider === "agent-cli")
      throw Error("Pass the original --agent, --model and --limit to continue CLI authorship")
    author.identity = identity
  }
  const seedDir = resolve(v.cold ? ".vibe/unseeded" : (v.records ?? "records"))
  const expectedSeedDigest = v.cold ? null : read(seedDir + ".sha256")
  if (!v.cold) verifySeedDir(seedDir, expectedSeedDigest)
  else assert(!existsSync(seedDir))
  if (cmd === "plan") {
    const rows = await previewSteps({ product, seedDir, expectedSeedDigest, author })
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
  const result = await runFactory({
    product,
    mode: writeSeedDir ? "record" : "replay",
    outDir,
    seedDir,
    expectedSeedDigest,
    writeSeedDir,
    author,
  })
  if (writeSeedDir) {
    const { manifestSha256 } = verifySeedDir(writeSeedDir)
    writeFileSync(writeSeedDir + ".sha256", manifestSha256 + "\n")
    save(writeSeedDir + ".identity.json", author.identity)
    console.log("Review generated code before CI. Records", writeSeedDir)
  }
  console.log(
    product.architecture,
    product.language,
    product.fork,
    result.hits + " reused",
    result.misses + " new",
    Math.round(result.elapsedMs) + "ms",
    result.journaledEvidenceCount + " receipts",
  )
  if (cmd === "ci") {
    const { verify } = await import("./factory/ci.mjs")
    const report = await verify(product, result, v)
    console.log(report.checks, "CI", Math.round(report.elapsedMs) + "ms")
  }
}
main().catch((e) => {
  console.error(String(e.message || e).slice(0, 1200))
  process.exitCode = 1
})
