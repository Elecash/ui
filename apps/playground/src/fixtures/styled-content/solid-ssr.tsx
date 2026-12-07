import { hydrateFixture } from "../../ssr/hydrate"
import { Fixture } from "./solid"

// Server renders, then the client hydrates. Every mismatch Solid reports is recorded.
function mount(root: HTMLElement) {
  return hydrateFixture(root, "styled-content", () => <Fixture />)
}

export { mount }
