import { Field, FieldControl, FieldLabel } from "@ui-sdk/solid/field"
import {
  type TriggerMenuDataItem,
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuList,
} from "@ui-sdk/solid/trigger-menu"
import { createSignal, For } from "solid-js"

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

function Example() {
  let scroller: HTMLDivElement | undefined
  const [scrollTop, setScrollTop] = createSignal(0)

  return (
    <TriggerMenu
      triggers={[{ char: "#", items: issues }]}
      onOpenChange={(open) => open && setScrollTop(0)}
      onHighlight={(value, { index }) => {
        const el = scroller
        if (el && index >= 0) {
          el.scrollTop = scrollForRow(index, el.scrollTop, el.clientHeight, row)
        }
      }}
    >
      <Field>
        <FieldLabel>Message</FieldLabel>
        <FieldControl
          render={(props) => (
            <TriggerMenuInput
              {...props}
              placeholder="Type # to link an issue…"
            />
          )}
        />
      </Field>
      <TriggerMenuContent>
        <div
          ref={scroller}
          onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
        >
          <TriggerMenuList>
            {(state) => {
              const items = () => state.items as TriggerMenuDataItem[]
              const rows = () =>
                visibleRows(scrollTop(), height, items().length, row)
              return (
                <div style={{ height: `${items().length * row}px` }}>
                  <For each={items().slice(rows().start, rows().end)}>
                    {(item, offset) => (
                      <TriggerMenuItem
                        value={item.value}
                        label={item.label}
                        index={rows().start + offset()}
                        style={{
                          top: `${(rows().start + offset()) * row}px`,
                          height: `${row}px`,
                        }}
                      >
                        {item.label}
                      </TriggerMenuItem>
                    )}
                  </For>
                </div>
              )
            }}
          </TriggerMenuList>
        </div>
      </TriggerMenuContent>
    </TriggerMenu>
  )
}

export { Example }
