<script lang="ts">
  import {
    Select,
    SelectLabel,
    SelectTrigger,
    SelectValue,
  } from "@ui-sdk/svelte/select"
  import { styledContentFixture as f } from "tests/fixtures/styled-content.ts"
  import StyledSelectContent from "./StyledSelectContent.svelte"
</script>

<div class="fixture">
  <button>Before</button>
  <Select items={f.items} defaultOpen>
    <SelectLabel>{f.label}</SelectLabel>
    <SelectTrigger><SelectValue /></SelectTrigger>
    <StyledSelectContent />
  </Select>
</div>
