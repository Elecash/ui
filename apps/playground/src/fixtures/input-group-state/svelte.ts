import { mount as mountComponent } from "svelte"
import InputGroupStateFixture from "./InputGroupStateFixture.svelte"

function mount(root: HTMLElement) {
  mountComponent(InputGroupStateFixture, { target: root })
}

export { mount }
