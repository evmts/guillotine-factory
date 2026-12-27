import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { sha256 } from "./cache.mjs"
import { rules, forks } from "./prompts.mjs"

export function vectors(workspace, files) {
  return Object.keys(files)
    .filter((f) => f.startsWith("test/") && f.endsWith(".json"))
    .flatMap((f) => {
      const cases = JSON.parse(readFileSync(join(workspace, f)))
      assert(Array.isArray(cases) && cases.length, "Missing cases in " + f)
      return cases
    })
}

// Seeded, independent of the generated language or dispatch strategy.
export function properties(product) {
  const rows = []
  const add = (code, gas, expect, args = {}) => rows.push({ input: { code, gas, ...args }, expect })
  const exact = (stack, output = "") => ({ status: "ok", stack, gas: 0, output })
  const fault = (status) => ({ status, gas: 0 })
  const active = rules(product).eips
  for (const [eip, code, gas, stack] of [
    [3855, "5f", 2, ["0"]],
    [7939, "60011e", 8, ["ff"]],
    [145, "600160011b", 9, ["2"]],
    [1153, "60005c", 103, ["0"]],
    [5656, "6000600060005e", 12, []],
  ]) {
    add(code, gas, active.includes(eip) ? exact(stack) : fault("invalid"))
    add(code, gas, exact(stack), { eips: [eip] })
    add(code, gas, fault("invalid"), { eips: [] })
    add(code, gas - 1, fault("out_of_gas"), { eips: [eip] })
  }
  add("60006000fd", 6, { ...exact([]), status: "revert" }, { eips: [140] })
  add("60006000fd", 6, fault("invalid"), { eips: [] })
  add("61010060010a", 116, exact(["1"]), { eips: [160] })
  add("61010060010a", 36, exact(["1"]), { eips: [] })
  add("6003565b5800", 14, { ...exact(["4"]), trace: [0, 2, 3, 4, 5] }, { trace: true })
  add("605b600156", 100, fault("bad_jump"))
  add("6000".repeat(1025), 4000, fault("overflow"))
  add("6000".repeat(1024), 3072, exact(Array(1024).fill("0")))
  add("6001809001", 12, exact(["2"]))
  add("7f" + "ff".repeat(32) + "51", 30000000, fault("out_of_gas"))
  add("60007f" + "ff".repeat(32) + "f3", 6, exact([]))
  add("6102c051", 76, exact(["0"]))
  add("6102c051", 75, fault("out_of_gas"))
  add("600460006000376003600060015e60046000f3", 39, exact([], "ababcd12"), { eips: [5656], data: "abcd1234" })
  add("600160005d", 106, exact([]), { eips: [1153] })
  add("60005c", 103, exact(["0"]), { eips: [1153] })
  add("600160005d", 106, fault("static"), { eips: [1153], static: true })
  add("60zz", 100, fault("invalid"))
  // 129 words cost 419 gas. Store across a page boundary and copy onto the same page.
  add("602a610fff526020610ffff3", 434, exact([], "2a".padStart(64, "0")))
  add("602a610fff526020610ffff3", 433, fault("out_of_gas"))
  add("6004610ffe600037", 1000, { status: "ok", gas: 982 })
  add("60046000610ffe376003610ffe610fff5e6004610ffef3", 455, exact([], "ababcd12"), {
    eips: [5656],
    data: "abcd1234",
  })
  let seed = 0x4755494c
  const word = () =>
    BigInt(
      "0x" +
        Array.from({ length: 8 }, () => {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
          return seed.toString(16).padStart(8, "0")
        }).join(""),
    )
  const push = (n) => "7f" + n.toString(16).padStart(64, "0")
  const hex = (n) => BigInt.asUintN(256, n).toString(16)
  for (let i = 0; i < 32; i++) {
    const a = word(),
      b = word(),
      n = word() || 1n
    for (const [op, gas, result] of [
      ["01", 3, a + b],
      ["02", 5, a * b],
      ["03", 3, a - b],
      ["04", 5, a / b],
      ["06", 5, a % b],
      ["18", 3, a ^ b],
      ["08", 8, (a + b) % n],
      ["09", 8, (a * b) % n],
    ]) {
      const ternary = op === "08" || op === "09"
      add((ternary ? push(n) : "") + push(b) + push(a) + op, gas + (ternary ? 9 : 6), exact([hex(result)]))
    }
  }
  return rows
}

export function compare(rows, stdout) {
  const lines = stdout.trim().split("\n")
  assert(rows.length && lines.length === rows.length, "Missing or extra responses")
  return rows.map(({ expect }, i) => {
    const value = JSON.parse(lines[i])
    assert(expect && Object.hasOwn(expect, "status") && Object.hasOwn(expect, "gas"))
    for (const [key, want] of Object.entries(expect))
      assert.deepEqual(value[key], want, "case " + i + " " + key)
    return value
  })
}

// Accept a pinned GeneralStateTests JSON file. Send the case inputs only.
export function states(product, { fixtures, digest }) {
  assert(fixtures && /^[0-9a-f]{64}$/.test(digest), "Complete CI requires --fixtures FILE --digest SHA256")
  const bytes = readFileSync(fixtures)
  assert.equal(sha256(bytes), digest, "Fixture digest mismatch")
  const rows = []
  for (const { env, pre, transaction, post, config } of Object.values(JSON.parse(bytes))) {
    assert(env && pre && transaction && post && Object.keys(post).length)
    for (const [fork, cases] of Object.entries(post)) {
      const alias = {
        Paris: "merge",
        TangerineWhistle: "tangerine_whistle",
        SpuriousDragon: "spurious_dragon",
        EIP150: "tangerine_whistle",
        EIP158: "spurious_dragon",
        ConstantinopleFix: "petersburg",
        MuirGlacier: "muir_glacier",
        ArrowGlacier: "arrow_glacier",
        GrayGlacier: "gray_glacier",
      }
      const name = alias[fork] ?? fork.toLowerCase()
      assert(
        forks.includes(name) && forks.indexOf(name) <= forks.indexOf(product.fork),
        "Unsupported fixture fork " + fork,
      )
      assert(Array.isArray(cases) && cases.length)
      for (const { hash, logs, indexes, expectException } of cases) {
        for (const x of [hash, logs]) assert(/^0x[a-fA-F0-9]{64}$/.test(x), "Malformed fixture digest")
        for (const field of ["data", "gas", "value"])
          assert(Number.isInteger(indexes[field]) && indexes[field] >= 0)
        rows.push({
          input: { fork, env, pre, transaction, indexes, config },
          expect: { stateRoot: hash, logsHash: logs, exception: expectException ?? null },
        })
      }
    }
  }
  assert(rows.length, "Empty state suite")
  return rows
}
export function compareStates(rows, stdout) {
  const lines = stdout.trim().split("\n")
  assert(rows.length && lines.length === rows.length, "Missing or extra state results")
  rows.forEach(({ expect, location }, i) =>
    assert.deepEqual(JSON.parse(lines[i]), expect, "State case " + (location ?? i)),
  )
}
