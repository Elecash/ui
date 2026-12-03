import { mount as mountComponent } from "svelte"
import TabsNumbersFixture from "./TabsNumbersFixture.svelte"

function mount(root: HTMLElement) {
  mountComponent(TabsNumbersFixture, { target: root })
}

export { mount }
