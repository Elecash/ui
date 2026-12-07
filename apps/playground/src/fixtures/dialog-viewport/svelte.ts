import { mount as mountComponent } from "svelte"
import DialogViewportFixture from "./DialogViewportFixture.svelte"

function mount(root: HTMLElement) {
  mountComponent(DialogViewportFixture, { target: root })
}

export { mount }
