// @vitest-environment node
import { tabs } from "@ui-sdk/core/tabs"
import { renderToString } from "@vue/server-renderer"
import { expect, test } from "vitest"
import { createSSRApp, defineComponent, h } from "vue"
import { providePartAttributes } from "../src/primitive"
import { Tabs, TabsList, TabsPanel, TabsTab } from "../src/tabs"

test("the parts get the attributes of their slot on the server", async () => {
  const html = await renderToString(
    createSSRApp(
      defineComponent({
        setup() {
          providePartAttributes(tabs, (slot, attributes) => ({
            ...attributes,
            class: `themed-${slot}`,
          }))
          return () =>
            h(Tabs, { defaultValue: "one" }, () =>
              h(TabsList, null, () => h(TabsTab, { value: "one" }, () => "One"))
            )
        },
      })
    )
  )
  expect(html).toContain('class="themed-root"')
  expect(html).toContain('class="themed-list"')
  expect(html).toContain('class="themed-tab"')
})

test("an id the function gives a tab is the one its panel names", async () => {
  const html = await renderToString(
    createSSRApp(
      defineComponent({
        setup() {
          providePartAttributes(tabs, (slot, attributes) =>
            slot === "tab" ? { ...attributes, id: "given-tab" } : attributes
          )
          return () =>
            h(Tabs, { defaultValue: "one" }, () => [
              h(TabsList, null, () => [
                h(TabsTab, { value: "one" }, () => "One"),
              ]),
              h(TabsPanel, { value: "one" }, () => "Panel"),
            ])
        },
      })
    )
  )
  expect(html).toContain('id="given-tab"')
  expect(html).toContain('aria-labelledby="given-tab"')
})
