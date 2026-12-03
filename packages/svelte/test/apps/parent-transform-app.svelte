<script lang="ts">
  import type { TokenInputValue } from "@ui-sdk/core/token-input"
  import {
    Input,
    TokenInput,
    TokenInputEditor,
    Toggle,
    ToggleGroup,
  } from "../../src"
  import { Picker, PickerItem, PickerLabel } from "./picker-parts"

  let code = $state("")
  let invite = $state<TokenInputValue>([])
  let fruit = $state("apple")
  const picked = new Set<string>()
  let shown = $state<string[]>([])

  const tokenize = (next: TokenInputValue) => {
    const last = next.at(-1)
    invite =
      typeof last === "string" && last.endsWith(",")
        ? [
            ...next.slice(0, -1),
            {
              type: "email",
              value: last.slice(0, -1),
              label: last.slice(0, -1),
            },
          ]
        : next
  }
</script>

<Input
  aria-label="Code"
  value={code}
  onValueChange={(next) => (code = next.toUpperCase())}
/>
<TokenInput value={invite} onValueChange={tokenize}>
  <TokenInputEditor aria-label="Invite" />
</TokenInput>
<Picker value={fruit} onValueChange={(next) => (fruit = next.toUpperCase())}>
  {#snippet children(state)}
    <output>{state.value}</output>
    <PickerItem value="pear"
      ><PickerLabel type="button">pear</PickerLabel></PickerItem
    >
  {/snippet}
</Picker>
<ToggleGroup
  multiple
  bind:value={
    () => [...picked],
    (next) => {
      picked.clear()
      next.forEach((item) => picked.add(item))
      shown = [...picked]
    }
  }
>
  <Toggle value="a">A</Toggle>
</ToggleGroup>
<p>{shown.join()}</p>
