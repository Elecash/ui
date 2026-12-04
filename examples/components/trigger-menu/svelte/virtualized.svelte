<script lang="ts">
  import { Field, FieldControl, FieldLabel } from "@ui-sdk/svelte/field"
  import {
    type TriggerMenuDataItem,
    TriggerMenu,
    TriggerMenuContent,
    TriggerMenuInput,
    TriggerMenuItem,
    TriggerMenuList,
  } from "@ui-sdk/svelte/trigger-menu"

  const issues = Array.from({ length: 10_000 }, (_, index) => ({
    value: `issue-${index + 1}`,
    label: `Issue ${index + 1}`,
  }))

  function visibleRows(
    scrollTop: number,
    height: number,
    count: number,
    row: number
  ) {
    const start = Math.max(0, Math.floor(scrollTop / row) - 4)
    const end = Math.min(count, Math.ceil((scrollTop + height) / row) + 4)
    return { start, end }
  }

  function scrollForRow(
    index: number,
    scrollTop: number,
    height: number,
    row: number
  ) {
    const top = index * row
    if (top < scrollTop) {
      return top
    }
    if (top + row > scrollTop + height) {
      return top + row - height
    }
    return scrollTop
  }

  const row = 32
  const height = 256

  let scroller: HTMLDivElement | undefined = $state()
  let scrollTop = $state(0)

  function visible(items: TriggerMenuDataItem[]) {
    const { start, end } = visibleRows(scrollTop, height, items.length, row)
    return items
      .slice(start, end)
      .map((item, offset) => ({ item, index: start + offset }))
  }
</script>

<TriggerMenu
  triggers={[{ char: "#", items: issues }]}
  onOpenChange={(open) => open && (scrollTop = 0)}
  onHighlight={(value, { index }) => {
    const el = scroller
    if (el && index >= 0) {
      el.scrollTop = scrollForRow(index, el.scrollTop, el.clientHeight, row)
    }
  }}
>
  <Field>
    <FieldLabel>Message</FieldLabel>
    <FieldControl>
      {#snippet render({ props })}
        <TriggerMenuInput {...props} placeholder="Type # to link an issue…" />
      {/snippet}
    </FieldControl>
  </Field>
  <TriggerMenuContent>
    <div
      bind:this={scroller}
      onscroll={(event) => (scrollTop = event.currentTarget.scrollTop)}
    >
      <TriggerMenuList>
        {#snippet children(state)}
          <div style:height="{state.items.length * row}px">
            {#each visible(state.items as TriggerMenuDataItem[]) as { item, index } (item.value)}
              <TriggerMenuItem
                value={item.value}
                label={item.label}
                {index}
                style="top: {index * row}px; height: {row}px"
              >
                {item.label}
              </TriggerMenuItem>
            {/each}
          </div>
        {/snippet}
      </TriggerMenuList>
    </div>
  </TriggerMenuContent>
</TriggerMenu>
