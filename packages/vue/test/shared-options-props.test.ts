import { readFileSync } from "node:fs"
import ts from "typescript"
import { expect, test } from "vitest"
import { compileScript, parse, registerTS } from "vue/compiler-sfc"

registerTS(() => ts)

function compileProps(type: string, from: string) {
  const filename = new URL("./Wrapper.vue", import.meta.url).pathname
  const { descriptor } = parse(
    `<script setup lang="ts" generic="T">
import type { ${type} } from "${from}"
defineProps<${type}<T>>()
</script>`,
    { filename }
  )
  return compileScript(descriptor, {
    id: "wrapper",
    fs: {
      fileExists: (file) => ts.sys.fileExists(file),
      readFile: (file) => readFileSync(file, "utf8"),
    },
  }).content
}

test.each([
  ["SelectSharedOptions", "../src/select", "open: { type: Boolean"],
  ["ComboboxSharedOptions", "../src/combobox", "query: { type: String"],
  ["ListboxSharedOptions", "../src/listbox", "activation: { type: String"],
])("defineProps resolves %s", (type, from, prop) => {
  expect(compileProps(type, from)).toContain(prop)
})

test("defineProps can't resolve SelectOptions, a union over multiple", () => {
  expect(() => compileProps("SelectOptions", "../src/select")).toThrow(
    "Unresolvable type"
  )
})
