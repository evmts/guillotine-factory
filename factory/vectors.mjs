import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"

export function vectors(workspace, files) {
  const paths = Object.keys(files).filter((f) => f.startsWith("test/") && f.endsWith(".json"))
  assert(paths.length, "Missing kernel vector files")
  return paths.flatMap((file) => {
    const cases = JSON.parse(readFileSync(join(workspace, file)))
    assert(Array.isArray(cases) && cases.length, "Missing cases in " + file)
    for (const [index, row] of cases.entries()) {
      const where = file + " case " + index
      assert(typeof row?.input?.code === "string" && Number.isSafeInteger(row.input.gas), "Invalid VM input in " + where)
      assert(typeof row.expect?.status === "string" && Number.isSafeInteger(row.expect.gas), "Missing expected status or gas in " + where)
    }
    return cases
  })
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
