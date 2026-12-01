// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { createApp, h, ref, type App } from "vue"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "../src"

Element.prototype.getAnimations ??= () => []

const apps: App[] = []
afterEach(() => {
  apps.splice(0).forEach((app) => app.unmount())
  vi.restoreAllMocks()
})

const settled = () => new Promise((resolve) => setTimeout(resolve))

test.each(["rows first", "close first"])(
  "a panel closed as rows are added folds from its new height: %s",
  async (order) => {
    const computed = window.getComputedStyle
    vi.spyOn(window, "getComputedStyle").mockImplementation((el, pseudo) => {
      const style = computed(el, pseudo)
      if ((el as HTMLElement).dataset?.slot !== "collapsible-panel") {
        return style
      }
      const height = `${el.querySelectorAll("p").length * 28}px`
      return new Proxy(style, {
        get: (target, key) =>
          key === "height" ? height : Reflect.get(target, key),
      })
    })
    const open = ref(true)
    const rows = ref(["one", "two"])
    const el = document.createElement("div")
    document.body.append(el)
    const app = createApp(() =>
      h(
        Collapsible,
        {
          open: open.value,
          "onUpdate:open": (next: boolean) => (open.value = next),
        },
        () => [
          h(CollapsibleTrigger, null, () => "Rows"),
          h(CollapsiblePanel, null, () =>
            rows.value.map((row) => h("p", { key: row }, row))
          ),
        ]
      )
    )
    apps.push(app)
    app.mount(el)
    await settled()
    const panel = el.querySelector<HTMLElement>(
      '[data-slot="collapsible-panel"]'
    )!
    Object.defineProperty(panel, "scrollHeight", {
      get: () => panel.querySelectorAll("p").length * 28,
    })
    // A running exit animation, as the docs' height animation gives.
    panel.getAnimations = () =>
      panel.hasAttribute("data-ending-style")
        ? [
            {
              finished: new Promise((resolve) => setTimeout(resolve, 10)),
            } as unknown as Animation,
          ]
        : []
    const heights: string[] = []
    const write = panel.style.setProperty.bind(panel.style)
    vi.spyOn(panel.style, "setProperty").mockImplementation(
      (name, value, priority) => {
        if (name === "--collapsible-panel-height") {
          heights.push(value!)
        }
        write(name, value, priority)
      }
    )
    if (order === "rows first") {
      rows.value.push("three")
      open.value = false
    } else {
      open.value = false
      rows.value.push("three")
    }
    await vi.waitFor(() => expect(heights.at(-1)).toBe("0px"))
    expect(heights.slice(-2)).toEqual(["84px", "0px"])
  }
)
