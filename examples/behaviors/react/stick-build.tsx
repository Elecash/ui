import * as React from "react"
import {
  createStickToBottom,
  css,
  definePrimitive,
  type StickToBottomState,
} from "@ui-sdk/core"
import { Button } from "@ui-sdk/react/button"
import { createParts } from "@ui-sdk/react/primitive"

const routes = [
  "/",
  "/pricing",
  "/blog",
  "/blog/spring-update",
  "/docs",
  "/docs/getting-started",
  "/about",
  "/careers",
  "/contact",
  "/account",
]

const lines: { text: string; tone?: "good" | "warn" }[] = [
  { text: "Cloning the main branch" },
  { text: "Restored the build cache" },
  { text: "Installing packages" },
  { text: "Installed 214 packages", tone: "good" },
  { text: "Checking types" },
  { text: "No type errors", tone: "good" },
  { text: "Running 48 tests" },
  ...routes.map((route) => ({ text: `Tested ${route}` })),
  { text: "48 tests passed", tone: "good" },
  { text: "Compiling" },
  ...routes.map((route) => ({ text: `Compiled ${route}` })),
  { text: "hero.png is larger than 1 MB", tone: "warn" },
  { text: "Optimized 38 images" },
  { text: "Rendering pages" },
  ...routes.map((route) => ({ text: `Rendered ${route}` })),
  { text: "Uploading 92 files" },
  { text: "Checking the new version" },
  { text: "Ready at preview.example.com", tone: "good" },
]

const pace = 240

type DeployState = StickToBottomState & { shown: number }

const deploy = definePrimitive({
  name: "deploy",
  state: (): DeployState => ({
    shown: lines.length,
    following: true,
    atBottom: true,
    unseen: false,
  }),
  api: (context) => {
    const { store } = context
    const stick = createStickToBottom({
      onChange: (state) => store.set(state),
    })
    let timer: ReturnType<typeof setInterval> | undefined
    context.onDestroy(() => clearInterval(timer))
    return {
      stick,
      run() {
        if (store.get().shown < lines.length) {
          return
        }
        store.set({ shown: 0 })
        stick.scrollToBottom()
        timer = setInterval(() => {
          const shown = store.get().shown + 1
          store.set({ shown })
          if (shown === lines.length) {
            clearInterval(timer)
          }
        }, pace)
      },
      follow() {
        if (store.get().following) {
          stick.release()
        } else {
          stick.scrollToBottom()
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { shown: number }>({
      state: (state) => ({ shown: state.shown }),
    }),
    output: slot({
      attrs: () => ({
        role: "log",
        "aria-live": "off",
        tabindex: "0",
        style: css({ overflow: "auto" }),
      }),
      bind: (el, { api }) => api.stick.connect(el),
    }),
    follow: slot({
      attrs: (state) => ({
        type: "button",
        "aria-pressed": String(state.following),
        "data-unseen": state.unseen ? "" : undefined,
      }),
      press: ({ api }) => api.follow(),
    }),
    run: slot({
      attrs: (state) => ({
        type: "button",
        "aria-disabled": state.shown < lines.length ? "true" : undefined,
      }),
      press: ({ api }) => api.run(),
    }),
  }),
})

const parts = createParts(deploy, {
  root: "section",
  output: "div",
  follow: "button",
  run: "button",
})

const Deploy = parts.Root

const DeployOutput = parts.Output

const DeployFollow = parts.Follow

const DeployRun = parts.Run

function seconds(count: number) {
  return `${((count * pace) / 1000).toFixed(1)}s`
}

function Example() {
  return (
    <Deploy aria-label="Production build">
      {({ shown }) => (
        <>
          <header>
            <div data-slot="deploy-title">
              <strong>Production</strong>
              <span role="status" data-slot="hint">
                {shown < lines.length
                  ? "Building"
                  : `Ready in ${seconds(lines.length)}`}
              </span>
            </div>
            <DeployFollow render={<Button data-size="sm" />}>
              Follow Output
            </DeployFollow>
            <DeployRun render={<Button data-size="sm" />}>Run Again</DeployRun>
          </header>
          <DeployOutput aria-label="Build output">
            {lines.slice(0, shown).map((line, index) => (
              <div key={index} data-slot="deploy-line" data-tone={line.tone}>
                <span>{seconds(index + 1)}</span>
                {line.text}
              </div>
            ))}
          </DeployOutput>
        </>
      )}
    </Deploy>
  )
}

export { Example }
