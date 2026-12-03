import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs"
import * as React from "react"
import { createRoot } from "react-dom/client"
import {
  describeChange,
  tabsNumbersFixture,
} from "tests/fixtures/tabs-numbers.ts"

function Fixture() {
  const [action, setAction] = React.useState("")
  return (
    <div className="fixture">
      <button>Before</button>
      <Tabs
        className="tabs"
        defaultValue={tabsNumbersFixture.defaultValue}
        onValueChange={(value) => setAction(describeChange(value))}
      >
        <TabsList className="tablist" aria-label={tabsNumbersFixture.label}>
          {tabsNumbersFixture.tabs.map((tab) => (
            <TabsTab key={tab.value} className="tab" value={tab.value}>
              {tab.label}
            </TabsTab>
          ))}
        </TabsList>
        {tabsNumbersFixture.tabs.map((tab) => (
          <TabsPanel key={tab.value} className="panel" value={tab.value}>
            {tab.content}
          </TabsPanel>
        ))}
      </Tabs>
      <output role="status" aria-label="Last action">
        {action}
      </output>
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
