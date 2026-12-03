// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { expect, test } from "vitest"
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "../src/accordion"
import { createAgent } from "../src/agent"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

function mount(...values: string[]) {
  const container = document.body.appendChild(document.createElement("div"))
  const root = createRoot(container)
  act(() =>
    root.render(
      <Accordion aria-label="Sections">
        {values.map((value) => (
          <AccordionItem key={value} value={value}>
            <AccordionHeader>
              <AccordionTrigger>Section {value}</AccordionTrigger>
            </AccordionHeader>
            <AccordionPanel>Body {value}</AccordionPanel>
          </AccordionItem>
        ))}
      </Accordion>
    )
  )
  return () => {
    act(() => root.unmount())
    container.remove()
  }
}

test.each([1, 2])(
  "snapshot reads a page remounted in the same task, %i items",
  (count) => {
    const values = ["a", "b"].slice(0, count)
    const agent = createAgent()
    const unmount = mount(...values)
    expect(agent.snapshot().length).toBeGreaterThan(0)
    unmount()
    mount(...values)
    expect(agent.snapshot().map(({ label }) => label)).toContain("Sections")
  }
)
