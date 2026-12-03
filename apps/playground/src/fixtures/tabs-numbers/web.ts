import {
  describeChange,
  tabsNumbersFixture,
} from "tests/fixtures/tabs-numbers.ts"

async function mount(root: HTMLElement) {
  root.innerHTML = `
    <div class="fixture">
      <button>Before</button>
      <ui-tabs class="tabs" default-value="${tabsNumbersFixture.defaultValue}">
        <ui-tabs-list class="tablist" aria-label="${tabsNumbersFixture.label}">
          ${tabsNumbersFixture.tabs
            .map(
              (tab) =>
                `<ui-tabs-tab value="${tab.value}"><button class="tab">${tab.label}</button></ui-tabs-tab>`
            )
            .join("")}
        </ui-tabs-list>
        ${tabsNumbersFixture.tabs
          .map(
            (tab) =>
              `<ui-tabs-panel class="panel" value="${tab.value}">${tab.content}</ui-tabs-panel>`
          )
          .join("")}
      </ui-tabs>
      <output role="status" aria-label="Last action"></output>
    </div>
  `
  root.querySelector("ui-tabs")!.addEventListener("valuechange", (event) => {
    root.querySelector("output")!.textContent = describeChange(
      (event as CustomEvent<{ value: unknown }>).detail.value
    )
  })
  await import("@ui-sdk/web/tabs")
}

export { mount }
