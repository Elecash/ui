import {
  Tabs,
  TabsIndicator,
  TabsList,
  TabsPanel,
  TabsTab,
} from "@ui-sdk/react/tabs"
import * as React from "react"
import { createRoot } from "react-dom/client"
import { perfItems, perfSize } from "tests/fixtures/perf.ts"

// N tab lists with an indicator each, like a settings page of cards. They
// mount together when "Mount" is pressed, so a gate can count that work.
const lists = perfItems(perfSize())
const tabs = perfItems(3)

function Fixture() {
  const [mounted, setMounted] = React.useState(false)
  return (
    <div
      className="fixture"
      style={{ flexDirection: "column", alignItems: "start" }}
    >
      <button>Before</button>
      <button onClick={() => setMounted(true)}>Mount</button>
      {(mounted ? lists : []).map((list) => (
        <Tabs key={list.value} className="tabs" defaultValue={tabs[0].value}>
          <TabsList className="tablist" aria-label={list.label}>
            {tabs.map((tab) => (
              <TabsTab key={tab.value} className="tab" value={tab.value}>
                {tab.label}
              </TabsTab>
            ))}
            <TabsIndicator className="indicator" />
          </TabsList>
          {tabs.map((tab) => (
            <TabsPanel key={tab.value} className="panel" value={tab.value}>
              {list.label} {tab.label} content.
            </TabsPanel>
          ))}
        </Tabs>
      ))}
      <button>After</button>
    </div>
  )
}

function mount(root: HTMLElement) {
  createRoot(root).render(<Fixture />)
}

export { mount }
