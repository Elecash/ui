import { mount as mountSvelte } from "svelte"
import ToastProgressFixture from "./ToastProgressFixture.svelte"

function mount(root: HTMLElement) {
  mountSvelte(ToastProgressFixture, { target: root })
}

export { mount }
