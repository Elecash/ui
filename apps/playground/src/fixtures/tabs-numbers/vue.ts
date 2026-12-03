import { createApp } from "vue"
import TabsNumbersFixture from "./TabsNumbersFixture.vue"

function mount(root: HTMLElement) {
  createApp(TabsNumbersFixture).mount(root)
}

export { mount }
