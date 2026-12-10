<script lang="ts">
  import { tabs } from "@ui-sdk/core/tabs"
  import { providePartAttributes } from "../../src/primitive"
  import { Tabs, TabsList, TabsTab } from "../../src/tabs"

  providePartAttributes(tabs, (_slot, attributes) => ({
    ...attributes,
    class: "inner",
  }))
</script>

<Tabs defaultValue="two" id="inner">
  <TabsList>
    <TabsTab value="two">Two</TabsTab>
  </TabsList>
</Tabs>
