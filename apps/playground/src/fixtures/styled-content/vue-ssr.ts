import { hydrateFixture } from "../../ssr/vue-hydrate"
import StyledContentFixture from "./StyledContentFixture.vue"

// Server renders in Node, then the client hydrates. Every mismatch Vue reports is recorded.
function mount(root: HTMLElement) {
  return hydrateFixture(root, StyledContentFixture)
}

export { StyledContentFixture as Fixture, mount }
