import { mount as mountComponent } from "svelte"
import FieldPopupFixture from "./FieldPopupFixture.svelte"

function mount(root: HTMLElement) {
  mountComponent(FieldPopupFixture, { target: root })
}

export { mount }
