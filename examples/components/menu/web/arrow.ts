import "@ui-sdk/web/menu"
import { log } from "../../../shared/web/log"

function mount(root: HTMLElement) {
  root.innerHTML = `
    <ui-menu>
      <ui-menu-trigger>
        <button>Share</button>
      </ui-menu-trigger>
      <ui-menu-content side-offset="10">
        <ui-menu-arrow></ui-menu-arrow>
        <ui-menu-item value="copy">Copy link</ui-menu-item>
        <ui-menu-item value="email">Send by email</ui-menu-item>
        <ui-menu-item value="embed">Embed</ui-menu-item>
      </ui-menu-content>
    </ui-menu>
  `
  root
    .querySelector("ui-menu")!
    .addEventListener("action", (event) =>
      log(root, `Chose ${event.detail.value}`)
    )
}

export { mount }
