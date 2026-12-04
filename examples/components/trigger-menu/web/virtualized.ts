import "@ui-sdk/web/trigger-menu"
import "@ui-sdk/web/field"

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

function mount(root: HTMLElement) {
  root.innerHTML = `
    <ui-trigger-menu>
      <ui-field>
        <ui-field-label>Message</ui-field-label>
        <ui-trigger-menu-input>
          <textarea placeholder="Type # to link an issue…"></textarea>
        </ui-trigger-menu-input>
      </ui-field>
      <ui-trigger-menu-content>
        <div>
          <ui-trigger-menu-list></ui-trigger-menu-list>
        </div>
      </ui-trigger-menu-content>
    </ui-trigger-menu>
  `
  const menu = root.querySelector("ui-trigger-menu")!
  const scroller = root.querySelector<HTMLElement>(
    "ui-trigger-menu-content > div"
  )!
  const list = root.querySelector<HTMLElement>("ui-trigger-menu-list")!

  let matches = issues
  const filter = (text: string) => {
    const needle = text.trim().toLowerCase()
    matches = needle
      ? issues.filter((item) => item.label.toLowerCase().includes(needle))
      : issues
  }

  const rendered = new Map<string, HTMLElement>()
  const render = () => {
    if (!matches.length) {
      return
    }
    list.style.height = `${matches.length * row}px`
    const { start, end } = visibleRows(
      scroller.scrollTop,
      height,
      matches.length,
      row
    )
    const visible = new Map(
      matches
        .slice(start, end)
        .map((item, offset) => [item.value, start + offset])
    )
    for (const [value, index] of visible) {
      const existing = rendered.get(value)
      if (existing) {
        existing.setAttribute("index", String(index))
        existing.style.top = `${index * row}px`
        continue
      }
      const item = matches[index]
      list.insertAdjacentHTML(
        "beforeend",
        `<ui-trigger-menu-item value="${item.value}" label="${item.label}" index="${index}" style="top: ${index * row}px; height: ${row}px">${item.label}</ui-trigger-menu-item>`
      )
      rendered.set(value, list.lastElementChild as HTMLElement)
    }
    for (const [value, el] of rendered) {
      if (visible.has(value)) {
        continue
      }
      el.remove()
      rendered.delete(value)
    }
  }
  render()
  menu.triggers = [{ char: "#", items: issues }]
  scroller.addEventListener("scroll", render)
  menu.addEventListener("querychange", (event) => {
    filter(event.detail.value)
    render()
  })
  menu.addEventListener("openchange", (event) => {
    if (event.detail.value) {
      filter(menu.api.getQuery())
      render()
    }
  })
  menu.addEventListener("highlight", (event) => {
    const { index } = event.detail
    if (index < 0) {
      return
    }
    scroller.scrollTop = scrollForRow(
      index,
      scroller.scrollTop,
      scroller.clientHeight,
      row
    )
    render()
  })
}

export { mount }
