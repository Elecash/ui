import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/solid/tabs"
import { render } from "@solidjs/web"
import { createSignal, For } from "solid-js"
import {
  describeChange,
  tabsNumbersFixture,
} from "tests/fixtures/tabs-numbers.ts"

function Fixture() {
  const [action, setAction] = createSignal("")
  return (
    <div class="fixture">
      <button>Before</button>
      <Tabs
        class="tabs"
        defaultValue={tabsNumbersFixture.defaultValue}
        onValueChange={(value) => setAction(describeChange(value))}
      >
        <TabsList class="tablist" aria-label={tabsNumbersFixture.label}>
          <For each={tabsNumbersFixture.tabs}>
            {(tab) => (
              <TabsTab class="tab" value={tab.value}>
                {tab.label}
              </TabsTab>
            )}
          </For>
        </TabsList>
        <For each={tabsNumbersFixture.tabs}>
          {(tab) => (
            <TabsPanel class="panel" value={tab.value}>
              {tab.content}
            </TabsPanel>
          )}
        </For>
      </Tabs>
      <output role="status" aria-label="Last action">
        {action()}
      </output>
    </div>
  )
}

function mount(root: HTMLElement) {
  render(() => <Fixture />, root)
}

export { Fixture, mount }
