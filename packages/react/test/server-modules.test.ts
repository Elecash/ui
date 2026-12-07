import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { afterAll, beforeAll, expect, test } from "vitest"
import { transpile } from "../../../scripts/build/transpile.mjs"

const packageDir = path.join(import.meta.dirname, "..")
const manifest = JSON.parse(
  readFileSync(path.join(packageDir, "package.json"), "utf8")
)
const entryFiles = Object.values<string | { default: string }>(
  manifest.publishConfig.exports
)
  .map((target) => (typeof target === "string" ? target : target.default))
  .filter((target) => target.endsWith(".js"))
  .map((target) => path.relative("dist", target))
let outDir: string

beforeAll(async () => {
  outDir = mkdtempSync(path.join(tmpdir(), "ui-sdk-react-build-"))
  await transpile({
    sourceDir: path.join(packageDir, "src"),
    outDir,
    useClient: true,
    serverModules: [...manifest.scripts.build.matchAll(/--server (\S+)/g)].map(
      ([, file]) => file
    ),
  })
}, 30_000)

afterAll(() => {
  rmSync(outDir, { recursive: true, force: true })
})

const codeOf = (file: string) => readFileSync(path.join(outDir, file), "utf8")
const isClient = (file: string) => codeOf(file).startsWith('"use client";')

function reachesReact(entry: string) {
  const files = [entry]
  for (const file of files) {
    const imports = codeOf(file).matchAll(/(?:from|import) "([^"]+)"/g)
    for (const [, specifier] of imports) {
      if (/^react(-dom)?(\/|$)/.test(specifier)) {
        return true
      }
      const local = path.join(path.dirname(file), specifier)
      if (specifier.startsWith(".") && !files.includes(local)) {
        files.push(local)
      }
    }
  }
  return false
}

test('an entry that reaches no React code ships without "use client"', () => {
  const plain = entryFiles.filter((file) => !reachesReact(file))
  expect(plain).toContain("agent.js")
  expect(plain.filter(isClient)).toEqual([])
})

test('a module with hooks or components keeps "use client"', () => {
  for (const file of [
    "accordion.js",
    "shortcuts.js",
    "toast.js",
    "use-primitive.js",
  ]) {
    expect(isClient(file), file).toBe(true)
  }
})
