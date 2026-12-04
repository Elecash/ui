<script setup lang="ts">
import { Field, FieldControl, FieldLabel } from "@ui-sdk/vue/field"
import {
  type TriggerMenuDataItem,
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuList,
} from "@ui-sdk/vue/trigger-menu"
import { ref } from "vue"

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

const scroller = ref<HTMLDivElement | null>(null)
const scrollTop = ref(0)

function highlight(_value: unknown, { index }: { index: number }) {
  const el = scroller.value
  if (el && index >= 0) {
    el.scrollTop = scrollForRow(index, el.scrollTop, el.clientHeight, row)
  }
}

function visible(items: TriggerMenuDataItem[]) {
  const { start, end } = visibleRows(scrollTop.value, height, items.length, row)
  return items
    .slice(start, end)
    .map((item, offset) => ({ item, index: start + offset }))
}
</script>

<template>
  <TriggerMenu
    :triggers="[{ char: '#', items: issues }]"
    @open-change="(open: boolean) => open && (scrollTop = 0)"
    @highlight="highlight"
  >
    <Field>
      <FieldLabel>Message</FieldLabel>
      <FieldControl>
        <template #render="{ props }">
          <TriggerMenuInput
            v-bind="props"
            placeholder="Type # to link an issue…"
          />
        </template>
      </FieldControl>
    </Field>
    <TriggerMenuContent>
      <div
        ref="scroller"
        @scroll="scrollTop = ($event.currentTarget as HTMLDivElement).scrollTop"
      >
        <TriggerMenuList v-slot="{ state }">
          <div :style="{ height: `${state.items.length * row}px` }">
            <TriggerMenuItem
              v-for="{ item, index } in visible(
                state.items as TriggerMenuDataItem[]
              )"
              :key="item.value"
              :value="item.value"
              :label="item.label"
              :index="index"
              :style="{ top: `${index * row}px`, height: `${row}px` }"
            >
              {{ item.label }}
            </TriggerMenuItem>
          </div>
        </TriggerMenuList>
      </div>
    </TriggerMenuContent>
  </TriggerMenu>
</template>
