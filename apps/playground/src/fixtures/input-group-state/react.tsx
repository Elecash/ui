import { Input, InputGroup } from "@ui-sdk/react/input"
import * as React from "react"
import { createRoot } from "react-dom/client"

function Fixture() {
  const [value, setValue] = React.useState("")
  // ?stop stops each keystroke at the input, as an app might.
  const stop = new URLSearchParams(location.search).has("stop")
  return (
    <div className="fixture">
      <button>Before</button>
      <InputGroup>
        {(state) => (
          <Input
            aria-label="Name"
            value={value}
            onValueChange={setValue}
            onInput={(event) => stop && event.stopPropagation()}
            className={state.filled ? "filled" : "empty"}
          />
        )}
      </InputGroup>
      <output>{value}</output>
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
