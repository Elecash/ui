import { mount as mountComponent } from "svelte"
import StyledContentFixture from "./StyledContentFixture.svelte"

function mount(root: HTMLElement) {
  mountComponent(StyledContentFixture, { target: root })
}

export { mount }
