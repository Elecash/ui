<script lang="ts">
  import { button } from "@ui-sdk/core/button"
  import { tabs } from "@ui-sdk/core/tabs"
  import { Button } from "../../src/button"
  import { providePartAttributes } from "../../src/primitive"
  import { Tabs, TabsList, TabsPanel, TabsTab } from "../../src/tabs"
  import Inner from "./part-attributes-inner.svelte"

  const theme: Record<string, string> = {
    root: "tabs",
    list: "tabs-list",
    tab: "tabs-tab",
    panel: "tabs-panel",
  }

  let size = $state("sm")

  providePartAttributes(tabs, (slot, attributes) => ({
    ...attributes,
    class: [theme[slot], attributes.class],
    "data-size": size,
  }))
  providePartAttributes(button, (_slot, attributes) => ({
    ...attributes,
    class: "outer-button",
  }))

  export const api = { setSize: (next: string) => (size = next) }
</script>

<Tabs defaultValue="one">
  <TabsList>
    <TabsTab value="one" class="mine">One</TabsTab>
  </TabsList>
  <TabsPanel value="one"><Button>Save</Button></TabsPanel>
</Tabs>
<Inner />
