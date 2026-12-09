import "@ui-sdk/web/tabs"
import { perfItems, perfSize } from "tests/fixtures/perf.ts"

// N tab lists with an indicator each, like a settings page of cards. They
// mount together when "Mount" is pressed, so a gate can count that work.
function mount(root: HTMLElement) {
  root.innerHTML = `
    <div class="fixture" style="flex-direction: column; align-items: start">
      <button>Before</button>
      <button>Mount</button>
      <div class="lists"></div>
      <button>After</button>
    </div>
  `
  const target = root.querySelector<HTMLElement>(".lists")!
  root.querySelectorAll("button")[1]!.addEventListener("click", () => {
    const tabs = perfItems(3)
    const lists = perfItems(perfSize())
      .map(
        (list) => `
        <ui-tabs class="tabs" default-value="${tabs[0].value}">
          <ui-tabs-list class="tablist" aria-label="${list.label}">${tabs
            .map(
              (tab) =>
                `<ui-tabs-tab value="${tab.value}"><button class="tab">${tab.label}</button></ui-tabs-tab>`
            )
            .join(
              ""
            )}<ui-tabs-indicator class="indicator"></ui-tabs-indicator></ui-tabs-list>
          ${tabs
            .map(
              (tab) =>
                `<ui-tabs-panel class="panel" value="${tab.value}">${list.label} ${tab.label} content.</ui-tabs-panel>`
            )
            .join("")}
        </ui-tabs>`
      )
      .join("")
    target.innerHTML = lists
  })
}

export { mount }
