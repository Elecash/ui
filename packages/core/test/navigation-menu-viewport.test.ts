// @vitest-environment jsdom
// Vue, Svelte, Solid and Angular bind a content before the parts inside it,
// like an icon that marks its list and so changes the content's size.
import { afterEach, expect, test, vi } from "vitest"
import { navigationMenu } from "../src/components/navigation-menu/navigation-menu"
import { mount } from "../src/testing/mount"

// `link` is a void tag in markup, so the link holding the icon is a plain element.
const markup = `<root aria-label="Main"><list>
  <item value="learn"><trigger>Learn</trigger></item>
  <item value="about"><trigger>About</trigger></item>
</list><viewport>
  <content value="learn" style="height: 40px"><link href="#docs">Docs</link></content>
  <content value="about"><a data-slot="navigation-menu-link" href="#team"><link-icon>*</link-icon>Team</a></content>
</viewport></root>`

const mounts: { unmount: () => void }[] = []
afterEach(() => {
  mounts.splice(0).forEach((mounted) => mounted.unmount())
  vi.restoreAllMocks()
  document.head.replaceChildren()
})

function recordViewportHeights() {
  const style = document.createElement("style")
  style.textContent =
    '[data-slot="navigation-menu-content"][data-has-icons] { height: 120px }'
  document.head.append(style)
  const heights: (string | null)[] = []
  const setProperty = CSSStyleDeclaration.prototype.setProperty
  vi.spyOn(CSSStyleDeclaration.prototype, "setProperty").mockImplementation(
    function (this: CSSStyleDeclaration, name, value, priority) {
      if (name === "--viewport-height") {
        heights.push(value)
      }
      setProperty.call(this, name, value, priority)
    }
  )
  return heights
}

test("the viewport opens at its content's size once the parts inside it have bound", async () => {
  const heights = recordViewportHeights()
  mounts.push(mount(navigationMenu, { defaultValue: "about" }, markup))
  await Promise.resolve()
  expect(heights).toEqual(["120px"])
})

test("the viewport opens at the size of the content opened last in the same task", async () => {
  const heights = recordViewportHeights()
  const view = mount(navigationMenu, { defaultValue: "learn" }, markup)
  mounts.push(view)
  view.api.setValue("about")
  await Promise.resolve()
  expect(heights).toEqual(["120px"])
})
