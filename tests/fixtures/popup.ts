import type { Locator, Page } from "@playwright/test"

// Helpers for behavior every popup shares, like Menu and Popover.

// A scroll box with a scrollbar at the bottom left of the page. Returns a point
// on its scrollbar, or nothing when the browser draws no scrollbars.
async function addScroller(page: Page) {
  return page.evaluate(() => {
    const style = document.createElement("style")
    style.textContent =
      "#scroller::-webkit-scrollbar { width: 16px; background: #ccc } #scroller::-webkit-scrollbar-thumb { background: #666 }"
    document.head.append(style)
    const el = document.createElement("div")
    el.id = "scroller"
    el.style.cssText =
      "position: fixed; left: 0; bottom: 0; width: 200px; height: 100px; overflow-y: scroll"
    el.innerHTML = '<div style="height: 400px"></div>'
    document.body.append(el)
    const width = el.offsetWidth - el.clientWidth
    const rect = el.getBoundingClientRect()
    return width > 0
      ? { x: rect.left + el.clientWidth + width / 2, y: rect.top + 50 }
      : undefined
  })
}

// Makes the page an Android phone's and keeps its open close watchers, so
// `pressBack` can send what the back gesture sends. Chromium only.
async function emulateAndroidBack(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "userAgent", {
      get: () =>
        "Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Mobile Safari/537.36",
    })
    type Watcher = EventTarget & { destroy(): void }
    const scope = window as unknown as {
      CloseWatcher: new () => Watcher
      __closeWatchers: Watcher[]
    }
    const Native = scope.CloseWatcher
    const watchers: Watcher[] = (scope.__closeWatchers = [])
    const forget = (watcher: Watcher) => {
      const index = watchers.indexOf(watcher)
      if (index !== -1) {
        watchers.splice(index, 1)
      }
    }
    scope.CloseWatcher = class extends Native {
      constructor() {
        super()
        watchers.push(this)
        this.addEventListener("close", () => forget(this))
      }
      destroy() {
        forget(this)
        super.destroy()
      }
    }
  })
}

// Android's back gesture as Chromium sends it: newest watcher first, a cancel
// (refusable only with a user activation to spend) that stops it when refused,
// then a close. Watchers made with no activation between them get it together.
async function pressBack(
  page: Page,
  { watchers = 1, cancelable = false } = {}
) {
  await page.evaluate(
    ({ count, cancelable }) => {
      type Watcher = EventTarget & { destroy(): void }
      const open = (window as unknown as { __closeWatchers: Watcher[] })
        .__closeWatchers
      for (const watcher of open.slice(-count).reverse()) {
        const cancel = new Event("cancel", { cancelable })
        watcher.dispatchEvent(cancel)
        if (cancel.defaultPrevented) {
          return
        }
        if (open.includes(watcher)) {
          watcher.destroy()
          watcher.dispatchEvent(new Event("close"))
        }
      }
    },
    { count: watchers, cancelable }
  )
}

// How many close watchers are open, each keeping Back from the page.
async function openCloseWatchers(page: Page) {
  return page.evaluate(
    () =>
      (window as unknown as { __closeWatchers: unknown[] }).__closeWatchers
        .length
  )
}

// Presses Escape on the focused element while an input method composes text,
// like a Japanese candidate list that Escape should close first.
async function composingEscape(page: Page) {
  await page.evaluate(() =>
    document.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        isComposing: true,
        bubbles: true,
        cancelable: true,
      })
    )
  )
}

// Puts a custom element before `el` whose open shadow root holds a button
// named "Shadow", like a design system's button inside a popup.
async function addShadowButton(el: Locator) {
  await el.evaluate((el) => {
    if (!customElements.get("shadow-button")) {
      customElements.define(
        "shadow-button",
        class extends HTMLElement {
          connectedCallback() {
            if (!this.shadowRoot) {
              this.attachShadow({ mode: "open" }).innerHTML =
                "<button>Shadow</button>"
            }
          }
        }
      )
    }
    el.before(document.createElement("shadow-button"))
  })
}

// Moves `el` into the open shadow root of an element that takes its place,
// like a component rendered inside a design system's custom element.
async function moveIntoShadowRoot(el: Locator) {
  await el.evaluate((el) => {
    const host = document.createElement("div")
    el.before(host)
    host.attachShadow({ mode: "open" }).append(el)
  })
}

// Focuses a button added to `popup`, then takes focus from it the way a page
// can. The shadow ways put it in a shadow root, and the closed ways hide its
// parent through the page's CSS, keyed on a class or a data attribute.
async function dropFocus(
  popup: Locator,
  how:
    | "remove"
    | "disable"
    | "hide"
    | "invisible"
    | "shadow"
    | "inert-host"
    | "closed-class"
    | "closed-data"
) {
  await popup.evaluate((el, how) => {
    const button = document.createElement("button")
    button.textContent = "Leaves"
    button.dataset.dropped = ""
    const host = el.appendChild(document.createElement("div"))
    if (how === "shadow" || how === "inert-host") {
      host.attachShadow({ mode: "open" }).append(button)
    } else {
      host.append(button)
    }
    document.head.append(
      Object.assign(document.createElement("style"), {
        textContent: ".closed > *, [data-closed] > * { display: none }",
      })
    )
    button.focus()
    if (how === "disable") {
      button.disabled = true
    } else if (how === "hide") {
      button.style.display = "none"
    } else if (how === "invisible") {
      button.style.visibility = "hidden"
    } else if (how === "inert-host") {
      host.inert = true
    } else if (how === "closed-class") {
      host.className = "closed"
    } else if (how === "closed-data") {
      host.dataset.closed = ""
    } else {
      button.remove()
    }
  }, how)
}

// Whether focus moved off the button `dropFocus` added, to `popup` or an element inside it.
async function holdsFocus(popup: Locator) {
  return popup.evaluate((el) => {
    let active = document.activeElement
    while (active?.shadowRoot?.activeElement) {
      active = active.shadowRoot.activeElement
    }
    return (
      !!active && !active.hasAttribute("data-dropped") && el.contains(active)
    )
  })
}

// Clips a list's popup to a few items, scrolling either the content or the list
// inside it, the two ways authors style a scrolling list.
async function scrollIn(listbox: Locator, part: "content" | "list") {
  await listbox.evaluate((list, part) => {
    const content = list.closest<HTMLElement>(".list-popup")!
    if (part === "list") {
      Object.assign(content.style, { maxHeight: "none", overflowY: "visible" })
    }
    Object.assign((part === "list" ? list : content).style, {
      maxHeight: "80px",
      overflowY: "auto",
    })
  }, part)
}

// Whether an element shows whole inside the ancestor that scrolls it.
async function scrolledIntoView(el: Locator) {
  return el.evaluate((el) => {
    let node = el.parentElement
    while (
      node &&
      !(
        /(auto|scroll)/.test(getComputedStyle(node).overflowY) &&
        node.scrollHeight > node.clientHeight
      )
    ) {
      node = node.parentElement
    }
    if (!node) {
      return false
    }
    const box = el.getBoundingClientRect()
    const view = node.getBoundingClientRect()
    return box.top >= view.top - 1 && box.bottom <= view.bottom + 1
  })
}

export {
  addScroller,
  addShadowButton,
  composingEscape,
  dropFocus,
  emulateAndroidBack,
  holdsFocus,
  moveIntoShadowRoot,
  openCloseWatchers,
  pressBack,
  scrollIn,
  scrolledIntoView,
}
