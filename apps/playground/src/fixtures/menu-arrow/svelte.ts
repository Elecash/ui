import { mount as mountComponent } from "svelte"
import MenuArrowFixture from "./MenuArrowFixture.svelte"

function mount(root: HTMLElement) {
  mountComponent(MenuArrowFixture, { target: root })
}

export { mount }
