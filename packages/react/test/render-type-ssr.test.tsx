// @vitest-environment node
import { createElement } from "react"
import { renderToString } from "react-dom/server"
import { expect, test } from "vitest"
import { Button } from "../src/button"
import { renderElement } from "../src/render-element"
import { Popover, PopoverContent, PopoverTrigger } from "../src/popover"

test("a button rendered as a link has no type on the server", () => {
  const html = renderToString(<Button render={<a href="/docs" />}>Docs</Button>)
  expect(html).toContain('<a href="/docs"')
  expect(html).not.toContain("type=")
})

test("a trigger rendered as a link has no type on the server", () => {
  const html = renderToString(
    <Popover>
      <PopoverTrigger render={<a href="#profile" />}>Profile</PopoverTrigger>
      <PopoverContent>Edit profile</PopoverContent>
    </Popover>
  )
  expect(html).toContain('<a href="#profile"')
  expect(html).not.toContain("type=")
})

test("a button element keeps its type, and an element keeps the type it sets", () => {
  const html = renderToString(
    <>
      <Button render={<button />}>Save</Button>
      <Button render={<a href="/feed.xml" type="application/rss+xml" />}>
        Feed
      </Button>
    </>
  )
  expect(html).toContain('type="button"')
  expect(html).toContain('type="application/rss+xml"')
})

test("a wrapper's own type that isn't a button's stays on its render element", () => {
  const html = renderToString(
    renderElement(
      "script",
      { type: "application/ld+json", children: "{}" },
      <script />
    )
  )
  expect(html).toContain('type="application/ld+json"')
})

test("a trigger rendered as a custom element keeps its type, which may submit a form without it", () => {
  const html = renderToString(
    <Popover>
      <PopoverTrigger render={createElement("md-filled-button")}>
        Profile
      </PopoverTrigger>
      <PopoverContent>Edit profile</PopoverContent>
    </Popover>
  )
  expect(html).toMatch(/<md-filled-button[^>]* type="button"/)
})

test("a button rendered as a custom element keeps its type on the server", () => {
  const html = renderToString(
    <Button render={createElement("md-filled-button")}>Save</Button>
  )
  expect(html).toMatch(/<md-filled-button[^>]* type="button"/)
})
