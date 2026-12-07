import { render } from "@solidjs/web"
import {
  Select,
  SelectContent,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/solid/select"
import { styledContentFixture as f } from "tests/fixtures/styled-content.ts"

function StyledSelectContent() {
  return <SelectContent class="popup styled" />
}

function Fixture() {
  return (
    <div class="fixture">
      <button>Before</button>
      <Select items={f.items} defaultOpen>
        <SelectLabel>{f.label}</SelectLabel>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <StyledSelectContent />
      </Select>
    </div>
  )
}

function mount(root: HTMLElement) {
  render(() => <Fixture />, root)
}

export { Fixture, mount }
