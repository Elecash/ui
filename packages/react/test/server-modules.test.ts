import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { afterAll, beforeAll, expect, test } from "vitest"
import { reachesReact } from "../../../scripts/build/server-modules.mjs"
import { transpile } from "../../../scripts/build/transpile.mjs"

const packageDir = path.join(import.meta.dirname, "..")
const manifest = JSON.parse(
  readFileSync(path.join(packageDir, "package.json"), "utf8")
)
const serverModules = [
  ...manifest.scripts.build.matchAll(/--server (\S+)/g),
].map(([, file]) => file)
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
    serverModules,
  })
}, 30_000)

afterAll(() => {
  rmSync(outDir, { recursive: true, force: true })
})

const isClient = (file: string) =>
  readFileSync(path.join(outDir, file), "utf8").startsWith('"use client";')
const isServerModule = (file: string) =>
  serverModules.some((source) => source.replace(/\.tsx?$/, ".js") === file)

test('every entry starts with "use client" exactly when it reaches React', () => {
  const wrong = entryFiles.filter(
    (file) =>
      isClient(file) !== (reachesReact(outDir, file) && !isServerModule(file))
  )
  expect(wrong).toEqual([])
  expect(isClient("agent.js")).toBe(false)
})

test('every module that reaches React starts with "use client" unless the build lists it as a server module', () => {
  const modules = readdirSync(outDir, { recursive: true, encoding: "utf8" })
  const wrong = modules.filter(
    (file) =>
      file.endsWith(".js") &&
      reachesReact(outDir, file) &&
      !isServerModule(file) &&
      !isClient(file)
  )
  expect(wrong).toEqual([])
})
