<script lang="ts">
  import type { ChangeDetails } from "@ui-sdk/core"
  import { usePrimitive } from "../../src/primitive"
  import { rating } from "./rating"

  let { changes }: { changes: ChangeDetails<"item-press">[] } = $props()

  let value = $state(1)
  const id = $props.id()
  const handle = usePrimitive(rating, () => ({
    id,
    value,
    onValueChange: (_next: number, details: ChangeDetails<"item-press">) => {
      changes.push(details)
    },
  }))
  export const rate = (next: number) => handle.api.rate(next)
  export const set = (next: number) => (value = next)
  export const current = () => handle.state.value
</script>
