import { createApp } from "vue"
import FieldPopupFixture from "./FieldPopupFixture.vue"

function mount(root: HTMLElement) {
  createApp(FieldPopupFixture).mount(root)
}

export { mount }
