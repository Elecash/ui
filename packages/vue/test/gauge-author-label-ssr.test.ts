// @vitest-environment node
// An `aria-label` names a Progress or Meter on its own, so the server
// points `aria-labelledby` only at a label that renders.
import { renderToString } from "@vue/server-renderer"
import { expect, test } from "vitest"
import { createSSRApp, h, type VNodeChild } from "vue"
import { Meter } from "../src/meter"
import {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
} from "../src/progress"

const render = (view: () => VNodeChild) =>
  renderToString(createSSRApp(() => view()))

const ids = (html: string) =>
  [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1])

test("a progress bar named with aria-label points at no label on the server", async () => {
  const html = await render(() =>
    h(Progress, { value: 40, "aria-label": "Uploading photos" }, () =>
      h(ProgressTrack, () => h(ProgressIndicator))
    )
  )
  expect(html).toContain('aria-label="Uploading photos"')
  expect(html).not.toContain("aria-labelledby")
})

test("a meter named with aria-label points at no label on the server", async () => {
  const html = await render(() =>
    h(Meter, { value: 40, "aria-label": "Storage" })
  )
  expect(html).toContain('aria-label="Storage"')
  expect(html).not.toContain("aria-labelledby")
})

test("a progress bar with a label still points at it on the server", async () => {
  const html = await render(() =>
    h(Progress, { value: 40 }, () => [
      h(ProgressLabel, () => "Uploading photos"),
      h(ProgressTrack, () => h(ProgressIndicator)),
    ])
  )
  const labelledBy = html.match(/aria-labelledby="([^"]+)"/)?.[1]
  expect(labelledBy).toBeDefined()
  expect(ids(html)).toContain(labelledBy)
})
