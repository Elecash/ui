// The attributes given to a part from around its root, written onto an
// element its author wrote, as in Angular and web components. Apart from
// `live`, so only a page that gives some ships it.
import { applyAttrs, releaseAttrs, styleDeclarations } from "./live"
import type { Attrs } from "./primitive-types"

// The classes each channel added to an element, which the author didn't write,
// and the declarations it wrote, each with the author's it wrote over.
const givenClasses = new WeakMap<HTMLElement, Map<string, Set<string>>>()
const givenStyles = new WeakMap<
  HTMLElement,
  Map<string, Map<string, [given: string, applied: string, original: string]>>
>()

// "a b", ["a", ["b", false]], { a: true } and the like, as class names.
const classNames = (value: unknown) =>
  [value]
    .flat(Infinity)
    .flatMap((name) =>
      typeof name === "string"
        ? [name]
        : name && typeof name === "object"
          ? Object.keys(name).filter(
              (key) => (name as Record<string, unknown>)[key]
            )
          : []
    )
    .flatMap((name) => name.split(/\s+/).filter(Boolean))

// { color: "red", "--gap": "4px", marginTop: 0 } as declarations.
// Numbers are pixels, as in React's `style`, apart from custom properties and
// the properties that take a plain number.
const unitless =
  /^(?:--|(?:animation-iteration-count|aspect-ratio|column-count|columns|fill-opacity|flex|flex-grow|flex-shrink|font-weight|grid-(?:area|column|row)(?:-end|-start)?|line-clamp|line-height|opacity|order|orphans|scale|stroke-opacity|stroke-width|tab-size|widows|z-index|zoom)$)/

const declarations = (style: object) =>
  Object.entries(style)
    .filter(([, value]) => value != null && value !== false)
    .map(([key, value]) => {
      const property = key.startsWith("--")
        ? key
        : key.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`)
      const px = typeof value === "number" && value && !unitless.test(property)
      return `${property}:${value}${px ? "px" : ""}`
    })
    .join(";")

/**
 * Writes the attributes a part was given from around its root onto an element
 * its author wrote, as a renderer that takes the author's merges them: its
 * classes join the author's, its styles join theirs declaration by
 * declaration, and what a previous call wrote and this one doesn't goes.
 * `channel` keeps it apart from the part's own attributes.
 */
function applyGiven(
  el: HTMLElement,
  attributes: Record<string, unknown>,
  channel: string
) {
  const plain: Attrs = {}
  let wrote = false
  for (const name in attributes) {
    const value = attributes[name]
    if (name === "class" || name === "style") {
      continue
    }
    if (typeof value === "string" || typeof value === "number") {
      plain[name] = String(value)
    } else if (value === true) {
      plain[name] = ""
    } else {
      continue
    }
    wrote = true
  }
  const next = classNames(attributes.class)
  const style = attributes.style
  const styles = styleDeclarations(
    style && typeof style === "object"
      ? declarations(style)
      : typeof style === "string"
        ? style
        : ""
  )
  let channels = givenClasses.get(el)
  const ours = channels?.get(channel)
  if (!ours && !wrote && !next.length && !styles.length) {
    return
  }
  giveStyles(el, styles, channel)
  // What this call drops goes back to what the author had, as a release does.
  if (ours) {
    releaseAttrs(el, channel, Object.keys(plain))
  }
  applyAttrs(el, plain, channel)
  const kept = new Set<string>()
  for (const name of next) {
    // A class the author wrote too stays theirs once this channel drops it.
    if (ours?.has(name) || !el.classList.contains(name)) {
      el.classList.add(name)
      kept.add(name)
    }
  }
  for (const name of ours ?? []) {
    if (!kept.has(name)) {
      el.classList.remove(name)
    }
  }
  if (!channels) {
    givenClasses.set(el, (channels = new Map()))
  }
  channels.set(channel, kept)
}

// A declaration the author wrote too comes back once it's no longer given,
// unless something else changed it since.
function giveStyles(
  el: HTMLElement,
  styles: [string, string][],
  channel: string
) {
  const before = givenStyles.get(el)?.get(channel)
  if (!before && !styles.length) {
    return
  }
  const now = new Map<string, [string, string, string]>()
  for (const [property, value] of styles) {
    const current = el.style.getPropertyValue(property)
    const last = before?.get(property)
    const ours = !!last && current === last[1]
    if (ours && last[0] === value) {
      now.set(property, last)
      continue
    }
    el.style.setProperty(property, value)
    // Read back, since the browser rewrites some values, like a hex color.
    now.set(property, [
      value,
      el.style.getPropertyValue(property),
      ours ? last[2] : current,
    ])
  }
  for (const [property, [, applied, original]] of before ?? []) {
    if (!now.has(property) && el.style.getPropertyValue(property) === applied) {
      if (original) {
        el.style.setProperty(property, original)
      } else {
        el.style.removeProperty(property)
      }
    }
  }
  let channels = givenStyles.get(el)
  if (!channels) {
    givenStyles.set(el, (channels = new Map()))
  }
  channels.set(channel, now)
}

export { applyGiven }
