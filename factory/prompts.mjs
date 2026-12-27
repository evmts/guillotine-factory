import assert from "node:assert/strict"
import { readFileSync, lstatSync, existsSync, mkdtempSync } from "node:fs"
import { resolve, join } from "node:path"
import { execFile } from "node:child_process"
import { sha256 } from "./cache.mjs"

const text = (file) => {
  const path = join("prompts", file)
  assert(lstatSync(path).isFile(), "Expected regular prompt file " + file)
  return readFileSync(path, "utf8").trim()
}
export const forks =
  "frontier homestead dao tangerine_whistle spurious_dragon byzantium constantinople petersburg istanbul muir_glacier berlin london arrow_glacier gray_glacier merge shanghai cancun prague osaka amsterdam bogota".split(
    " ",
  )
export const options = "fusion jit parallel trace abi wasm chains rollups devtools proofs pq network".split(
  " ",
)
export const proposals = JSON.parse(text("eips.json"))
const kernel = "stack arithmetic bits memory transient dispatch".split(" ")
const complete =
  "forks control context hash_log journal storage calls creation transactions delegation blobs precompiles curves blocks trie provider".split(
    " ",
  )
const identifier = /^[a-z][a-z0-9_-]{0,40}$/
const fence = (source) => JSON.parse(source.match(/```json\n([\s\S]*?)\n```/)?.[1] ?? "Missing JSON fence")
export function adapter(language) {
  assert(identifier.test(language), "Use a lowercase language ID")
  const brief = text("languages/" + language + ".md"),
    config = fence(brief)
  assert(/^[a-z][a-z0-9]{0,11}$/.test(config.extension), "Invalid file extension")
  for (const key of ["compile", "run", "unit", "state"])
    assert(
      Array.isArray(config[key]) &&
        config[key].length &&
        config[key].every((x) => typeof x === "string" && x.length && !x.includes("\0")),
      "Missing argv for " + key,
    )
  return { ...config, brief }
}

export function rules(p) {
  assert.deepEqual(
    Object.keys(p)
      .filter((k) => k !== "choices")
      .sort(),
    ["architecture", "disable", "enable", "fork", "language", "options", "scope"],
  )
  assert(["mini", "guillotine"].includes(p.architecture), "Unknown architecture")
  assert(["kernel", "complete"].includes(p.scope), "Unknown scope")
  assert(forks.includes(p.fork), "Unknown fork")
  for (const k of ["enable", "disable", "options"])
    assert(Array.isArray(p[k]) && p[k].length === new Set(p[k]).size, "Duplicate " + k)
  for (const o of p.options) {
    assert(options.includes(o) && p.scope === "complete", "Unsupported option " + o)
    if (["jit", "fusion"].includes(o))
      assert(p.architecture === "guillotine", "Optimization requires a scheduled interpreter")
    if (o === "rollups") assert(p.options.includes("chains"), "Rollups require chains")
    if (o === "devtools") assert(p.options.includes("trace"), "Developer tools require trace")
    if (o === "pq") assert(p.fork === "bogota", "Experimental PQ requires bogota")
  }
  const supported = Object.keys(proposals)
    .map(Number)
    .filter((n) => {
      const { lane, since } = proposals[n]
      return since !== "tooling" && (p.scope === "complete" || (kernel.includes(lane) && n !== 8024))
    })
  for (const n of [...p.enable, ...p.disable]) {
    assert(supported.includes(n), "EIP outside this profile: " + n)
    assert(!(p.enable.includes(n) && p.disable.includes(n)), "Conflicting EIP " + n)
  }
  const history = {}
  for (const fork of forks.slice(0, forks.indexOf(p.fork) + 1)) {
    const i = forks.indexOf(fork)
    history[fork] = supported.filter((n) => {
      const { since, until, optional } = proposals[n]
      return !optional && i >= forks.indexOf(since) && (!until || i < forks.indexOf(until))
    })
  }
  const eips = [...new Set([...history[p.fork], ...p.enable])]
    .filter((n) => !p.disable.includes(n))
    .sort((a, b) => a - b)
  for (const [n, requires] of [
    [7516, 4844],
    [7691, 4844],
    [7918, 4844],
    [8250, 8141],
    [8288, 8141],
    [2930, 2929],
    [7702, 2718],
  ])
    if (eips.includes(n)) assert(eips.includes(requires), "EIP " + n + " requires " + requires)
  return { fork: p.fork, history, eips, custom: p.enable.length + p.disable.length > 0 }
}

export function makeSteps(p) {
  const profile = rules(p),
    { extension: ext, brief, kernelContract } = adapter(p.language)
  const full = p.scope === "complete"
  let ports, portTests, conventions
  const published = "ports/" + p.language + "-complete.md"
  if (full && existsSync(join("prompts", published))) {
    const [spec, code] = text(published).split("## Interface")
    const [intro, tests] = spec.split("## Tests first")
    const block = (value) => value?.match(/```[a-z0-9_]+\n([\s\S]+?)\n```/)?.[1]
    ports = block(code)
    portTests = block(tests)
    conventions = intro.trim()
    assert(ports?.trim() && portTests?.trim(), "Expected contract and executable test blocks in " + published)
  }
  if (!full && kernelContract === true) {
    const source = text("ports/" + p.language + ".md")
    ports = source.match(/```[a-z0-9_]+\n([\s\S]+?)\n```/)?.[1]
    assert(ports?.trim(), "Missing source block for " + p.language)
  }
  const lanes = [
    ...kernel,
    ...(full ? complete : []),
    ...(full && p.architecture === "guillotine" ? ["schedule"] : []),
    ...p.options.slice().sort(),
  ]
  if ("choices" in p) {
    assert(p.choices && typeof p.choices === "object" && !Array.isArray(p.choices), "Expected choices object")
    for (const [id, pick] of Object.entries(p.choices))
      assert(
        lanes.includes(id) && typeof pick === "string" && identifier.test(pick),
        "Invalid choice for " + id,
      )
  }
  const design = text("design/" + p.scope + ".md")
  const steps = [],
    paths = new Map()
  function add(id, path, after, instruction, fixed, languageDependent = false) {
    assert(!paths.has(id) && after.every((x) => paths.has(x)), "Invalid dependency " + id)
    steps.push({
      id,
      actionName: "Guillotine/" + id,
      path,
      reads: after.map((x) => paths.get(x)),
      writes: [path],
      dependsOn: after,
      instruction,
      languageDependent,
      ...(fixed !== undefined ? { fixed } : {}),
    })
    paths.set(id, path)
  }
  const allRules = new Set([...Object.values(profile.history).flat(), ...profile.eips, ...p.disable])
  // A kernel supports all its activation edges at runtime, even on an older fork.
  if (!full)
    for (const n of Object.keys(proposals).map(Number))
      if (kernel.includes(proposals[n].lane) && n !== 8024) allRules.add(n)
  if (p.options.includes("trace")) allRules.add(3155)
  function lane(id) {
    const api = id === "contracts",
      end = id === "integration"
    const file = text((full ? "features/" : "kernel/") + id + ".md")
    const arch = ["dispatch", "schedule", "fusion", "jit"].includes(id)
      ? text("architecture/" + p.architecture + ".md")
      : ""
    const eips = [...allRules]
      .filter((n) => (lanes.includes(proposals[n].lane) ? proposals[n].lane : "forks") === id)
      .sort((a, b) => a - b)
    const notes = eips.map((n) => text("eips/" + n + ".md")).join("\n\n")
    const doc =
      [
        file.split("## Tests first")[0].trim(),
        arch,
        notes,
        p.choices?.[id] ? text("decisions/" + id + "/" + p.choices[id] + ".md") : "",
        api ? design : "",
        api && full ? "Selected module ports: " + lanes.join(", ") : "",
      ]
        .filter(Boolean)
        .join("\n\n") + "\n"
    const shared = api ? [] : ["contracts"]
    const wiring =
      full && ports && !api
        ? [
            conventions,
            end
              ? "Selected modules: " +
                lanes.join(", ") +
                ". Read runtime rules and select requested fork. Declare mod and wire each selected field at compile time."
              : "Own the " +
                id +
                " field. Export exactly that function. Inject all other behavior through contracts. No peer dependencies.",
            'Rust test targets use #[path = "../src/contracts.rs"] mod contracts; and the same pattern for the unit under test. Test the CLI via CARGO_BIN_EXE_vm. Never bypass signature checks.',
          ].join("\n")
        : ""
    const spec = file.split("## Tests first")[1]
    assert(spec, "Missing tests section for " + id)
    const [test, code] = spec.split("## Implementation")
    add(
      id + "-doc",
      "docs/" + id + ".md",
      api ? [] : ["contracts-doc"],
      "Render the normative requirements verbatim.",
      doc,
    )
    const testPath =
      p.language === "go"
        ? "src/" + id + "_test.go"
        : (p.language === "rust" ? "tests/" : "test/") + "test_" + id + "." + ext
    add(
      id + "-test",
      full ? testPath : "test/" + id + ".json",
      [...(full ? shared : []), id + "-doc"],
      full
        ? [
            brief,
            wiring,
            "Independently write executable tests before implementation. Only use contracts and injected fakes. Cover failure paths and activation edges.",
            test,
          ]
            .filter(Boolean)
            .join("\n\n")
        : "Render the reviewed executable vectors.",
      full ? (api && portTests ? portTests + "\n" : undefined) : JSON.stringify(fence(file), null, 2) + "\n",
      full,
    )
    add(
      id,
      "src/" + id + "." + ext,
      [...shared, id + "-doc", id + "-test", ...(end && !ports ? (full ? [...lanes, "rules"] : lanes) : [])],
      [
        brief,
        design,
        code?.trim(),
        full && !api
          ? "Keep the supplied tests intact. Add in-module regression tests for all remaining requirements in this test brief:\n" +
            test.trim()
          : "",
        wiring,
        ports && !api
          ? "Use exactly the public signatures in contracts. " +
            (end
              ? "Wire modules " +
                lanes.join(", ") +
                " against these types. Other modules are being authored concurrently."
              : "Export the specified entry point.")
          : "",
        end
          ? "Link all declared modules. At runtime default eips to the eips array in rules.json relative to the working directory. Export run via the CLI."
          : "Stay within this module. No imports from peers other than contracts.",
      ]
        .filter(Boolean)
        .join("\n\n"),
      api && ports ? ports + "\n" : undefined,
      true,
    )
  }
  lane("contracts")
  add(
    "rules",
    "rules.json",
    [],
    "Render the immutable hardfork and override table.",
    JSON.stringify(profile, null, 2) + "\n",
  )
  for (const id of lanes) lane(id)
  lane("integration")
  return steps
}

export function buildStepPrompt(p, step, upstreamFiles) {
  const system =
    "Guillotine Factory. Produce exactly the requested file as UTF-8. Do not fetch code, modify tests, hardcode vectors or provide a wrapper around another VM."
  const task = "Write " + step.path
  const prompt = [
    task,
    step.instruction,
    step.fixed,
    ...upstreamFiles.map((f) => "## Input " + f.path + "\n\n" + f.content),
  ]
    .filter(Boolean)
    .join("\n\n")
  return { system, task, prompt, specSlice: { scope: p.scope, instruction: step.instruction } }
}
export const identityOf = (step, author) =>
  step.fixed !== undefined ? { provider: "local", model: "markdown-v1", tools: [] } : author.identity

export function authorSettings({ model = "codex-session", agent, answers, limit = 0, jobs = 4 }) {
  assert(typeof model === "string" && model.trim().length > 0)
  assert(Number.isSafeInteger(jobs) && jobs >= 1 && jobs <= 36)
  const executable = agent ? resolve(agent) : null
  if (executable)
    assert(
      model !== "codex-session" && Number.isSafeInteger(limit) && limit > 0 && limit <= 200,
      "Specify --model and --limit 1..200",
    )
  return {
    identity: {
      provider: agent ? "agent-cli" : "interactive",
      model,
      tools: agent ? [sha256(readFileSync(executable))] : [],
    },
    executable,
    answers,
    remaining: limit,
    jobs,
    active: 0,
    queue: [],
  }
}
export async function produce(request, author) {
  const { step, stepKey, system, task, prompt } = request
  if (step.fixed !== undefined) return { content: step.fixed, tokens: 0, costUSD: 0 }
  let content
  if (author.executable) {
    assert(author.remaining-- > 0, "Agent call limit reached")
    if (author.active >= author.jobs) await new Promise((resolve) => author.queue.push(resolve))
    author.active++
    try {
      const cwd = mkdtempSync(resolve(".vibe", "author-"))
      content = await new Promise((ok, fail) => {
        const proc = execFile(
          author.executable,
          [],
          { cwd, env: { PATH: process.env.PATH, HOME: cwd }, timeout: 180000, maxBuffer: 1024 * 1024 },
          (error, stdout) => {
            if (error) fail(Error("Agent failed for " + step.id))
            else ok(stdout)
          },
        )
        proc.stdin.on("error", fail)
        const packet = { stepKey, id: step.id, path: step.path, model: author.identity.model, system, task, prompt }
        proc.stdin.end(JSON.stringify(packet) + "\n")
      })
    } finally {
      author.active--
      author.queue.shift()?.()
    }
  } else {
    assert(author.answers, "A cache miss requires an author")
    const path = join(author.answers, stepKey + ".txt")
    assert(existsSync(path) && lstatSync(path).isFile(), "Answer required for " + step.id + " at " + path)
    content = readFileSync(path, "utf8")
  }
  assert(
    content.trim() &&
      !content.trim().startsWith("```") &&
      !content.includes("\0") &&
      Buffer.byteLength(content) <= 1048576,
    "Expected raw source for " + step.path,
  )
  return { content }
}
