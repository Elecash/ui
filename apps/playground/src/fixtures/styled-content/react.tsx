import * as React from "react"
import { createRoot } from "react-dom/client"
import {
  Select,
  SelectContent,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select"
import { styledContentFixture as f } from "tests/fixtures/styled-content.ts"

function StyledSelectContent() {
  return <SelectContent className="popup styled" />
}

function Fixture() {
  return (
    <div className="fixture">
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
  createRoot(root).render(
    <React.StrictMode>
      <Fixture />
    </React.StrictMode>
  )
}

export { Fixture, mount }
