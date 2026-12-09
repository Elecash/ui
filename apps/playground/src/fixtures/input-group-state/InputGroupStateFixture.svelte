<script lang="ts">
  import { Input, InputGroup } from "@ui-sdk/svelte/input"

  let value = $state("")
  // ?stop stops each keystroke at the input, as an app might.
  const stop = new URLSearchParams(location.search).has("stop")
</script>

<div class="fixture">
  <button>Before</button>
  <InputGroup>
    {#snippet children(state)}
      <Input
        aria-label="Name"
        {value}
        onValueChange={(next) => (value = next)}
        oninput={(event) => stop && event.stopPropagation()}
        class={state.filled ? "filled" : "empty"}
      />
    {/snippet}
  </InputGroup>
  <output>{value}</output>
</div>
