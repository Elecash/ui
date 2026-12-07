import {
  menuArrowContentOptions,
  menuArrowFixture,
  menuArrowOptions,
} from "tests/fixtures/menu-arrow.ts"

async function mount(root: HTMLElement) {
  const { side } = menuArrowContentOptions()
  const { presentation } = menuArrowOptions()
  root.innerHTML = `
    <div class="fixture">
      <button>Before</button>
      <ui-menu>
        <ui-menu-trigger><button>${menuArrowFixture.trigger}</button></ui-menu-trigger>
        <ui-menu-content class="popup">
          <ui-menu-arrow class="arrow"></ui-menu-arrow>
          ${menuArrowFixture.items
            .map(
              (item) =>
                `<ui-menu-item class="item" value="${item}">${item}</ui-menu-item>`
            )
            .join("")}
        </ui-menu-content>
      </ui-menu>
      <button>After</button>
    </div>
  `
  if (side) {
    root.querySelector("ui-menu-content")!.setAttribute("side", side)
  }
  if (presentation) {
    root.querySelector("ui-menu")!.setAttribute("presentation", presentation)
  }
  await import("@ui-sdk/web/menu")
}

export { mount }
