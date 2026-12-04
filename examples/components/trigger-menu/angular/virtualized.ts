import { Component, ElementRef, signal, viewChild } from "@angular/core"
import { Field, FieldControl, FieldLabel } from "@ui-sdk/angular/field"
import {
  type TriggerMenuDataItem,
  type TriggerMenuHighlight,
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuList,
} from "@ui-sdk/angular/trigger-menu"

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

@Component({
  imports: [
    Field,
    FieldControl,
    FieldLabel,
    TriggerMenu,
    TriggerMenuContent,
    TriggerMenuInput,
    TriggerMenuItem,
    TriggerMenuList,
  ],
  template: `
    <ng-container
      uiTriggerMenu
      [triggers]="[{ char: '#', items: issues }]"
      (openChange)="$event && scrollTop.set(0)"
      (highlight)="scrollToRow($event)"
    >
      <div uiField>
        <label uiFieldLabel>Message</label>
        <textarea
          uiTriggerMenuInput
          uiFieldControl
          placeholder="Type # to link an issue…"
        ></textarea>
      </div>
      <div *uiTriggerMenuContent>
        <div #scroller (scroll)="scrollTop.set(scroller.scrollTop)">
          <div uiTriggerMenuList #list="uiTriggerMenuList">
            <div [style.height.px]="list.state().items.length * row">
              @for (
                entry of visible(list.state().items);
                track entry.item.value
              ) {
                <div
                  uiTriggerMenuItem
                  [value]="entry.item.value"
                  [label]="entry.item.label"
                  [index]="entry.index"
                  [style.top.px]="entry.index * row"
                  [style.height.px]="row"
                >
                  {{ entry.item.label }}
                </div>
              }
            </div>
          </div>
        </div>
      </div>
    </ng-container>
  `,
})
class Example {
  readonly issues = issues
  readonly row = 32
  readonly height = 256
  readonly scrollTop = signal(0)
  readonly scroller = viewChild<ElementRef<HTMLDivElement>>("scroller")

  scrollToRow(highlight: TriggerMenuHighlight) {
    const el = this.scroller()?.nativeElement
    if (el && highlight.index >= 0) {
      el.scrollTop = scrollForRow(
        highlight.index,
        el.scrollTop,
        el.clientHeight,
        this.row
      )
    }
  }

  visible(items: readonly unknown[]) {
    const { start, end } = visibleRows(
      this.scrollTop(),
      this.height,
      items.length,
      this.row
    )
    return (items as TriggerMenuDataItem[])
      .slice(start, end)
      .map((item, offset) => ({ item, index: start + offset }))
  }
}

export { Example }
