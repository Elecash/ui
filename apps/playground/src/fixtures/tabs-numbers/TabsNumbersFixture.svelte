<script lang="ts">
  import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/svelte/tabs"
  import {
    describeChange,
    tabsNumbersFixture,
  } from "tests/fixtures/tabs-numbers.ts"

  let action = $state("")
</script>

<div class="fixture">
  <button>Before</button>
  <Tabs
    class="tabs"
    defaultValue={tabsNumbersFixture.defaultValue}
    onValueChange={(value) => (action = describeChange(value))}
  >
    <TabsList class="tablist" aria-label={tabsNumbersFixture.label}>
      {#each tabsNumbersFixture.tabs as tab (tab.value)}
        <TabsTab class="tab" value={tab.value}>{tab.label}</TabsTab>
      {/each}
    </TabsList>
    {#each tabsNumbersFixture.tabs as tab (tab.value)}
      <TabsPanel class="panel" value={tab.value}>{tab.content}</TabsPanel>
    {/each}
  </Tabs>
  <output role="status" aria-label="Last action">{action}</output>
</div>
