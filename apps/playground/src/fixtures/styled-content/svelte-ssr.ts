import { hydrateFixture } from "../../svelte-ssr"
import StyledContentFixture from "./StyledContentFixture.svelte"

function mount(root: HTMLElement) {
  return hydrateFixture(root, "styled-content", StyledContentFixture, {})
}

export { mount }
