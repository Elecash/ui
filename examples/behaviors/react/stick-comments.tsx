import * as React from "react"
import {
  createStickToBottom,
  css,
  definePrimitive,
  type StickToBottomState,
} from "@ui-sdk/core"
import { Button } from "@ui-sdk/react/button"
import { Input } from "@ui-sdk/react/input"
import { createParts } from "@ui-sdk/react/primitive"
import { PauseIcon, PlayIcon, SendIcon, WheatIcon } from "lucide-react"

const viewers = ["Maya", "Jonas", "Priya", "Sam", "Lena", "Omar", "Ivy"]

const remarks = [
  "Hello from the night shift!",
  "What flour is that?",
  "Mine never rises like this",
  "Taking notes",
  "How long does it rest?",
  "Look at those bubbles",
  "Can I bake it without a lidded pot?",
  "First time here, loving it",
  "My starter is named Doug",
  "So that's what folding means",
  "Does it work with rye?",
  "Making this at the weekend",
  "The crust on that last loaf!",
  "Please show the scoring again",
  "Hungry now",
]

const limit = 40

type Comment = { id: number; name: string; text: string }

function remark(id: number): Comment {
  return {
    id,
    name: viewers[id % viewers.length],
    text: remarks[id % remarks.length],
  }
}

type LivestreamState = StickToBottomState & {
  comments: Comment[]
  live: boolean
  fresh: number
}

type LivestreamRootState = {
  comments: Comment[]
  live: boolean
  fresh: number
  away: boolean
}

const livestream = definePrimitive({
  name: "livestream",
  state: (): LivestreamState => ({
    comments: Array.from({ length: 10 }, (_, id) => remark(id)),
    live: false,
    fresh: 0,
    following: true,
    atBottom: true,
    unseen: false,
  }),
  api: (context) => {
    const { store } = context
    const stick = createStickToBottom({
      onChange: (state) =>
        store.set({ ...state, fresh: state.unseen ? store.get().fresh : 0 }),
    })
    let next = 10
    let timer: ReturnType<typeof setInterval> | undefined
    context.onDestroy(() => clearInterval(timer))
    function add(comment: Comment) {
      const { comments, fresh } = store.get()
      store.set({
        comments: [...comments, comment].slice(-limit),
        fresh: stick.get().following ? 0 : fresh + 1,
      })
    }
    return {
      stick,
      play() {
        const live = !store.get().live
        store.set({ live })
        clearInterval(timer)
        if (live) {
          timer = setInterval(() => add(remark(next++)), 1000)
        }
      },
      say(text: string) {
        if (!text) {
          return false
        }
        stick.scrollToBottom()
        add({ id: next++, name: "You", text })
        return true
      },
      latest() {
        stick.scrollToBottom()
        context.element("chat")?.focus()
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, LivestreamRootState>({
      state: (state) => ({
        comments: state.comments,
        live: state.live,
        fresh: state.fresh,
        away: !state.following && !state.atBottom,
      }),
    }),
    play: slot({
      attrs: (state) => ({
        type: "button",
        "aria-label": state.live ? "Pause stream" : "Play stream",
      }),
      press: ({ api }) => api.play(),
    }),
    chat: slot({
      attrs: () => ({
        role: "log",
        tabindex: "0",
        style: css({ overflow: "auto" }),
      }),
      bind: (el, { api }) => api.stick.connect(el),
    }),
    jump: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api }) => api.latest(),
    }),
    composer: slot({
      on: {
        submit: (event, { el, api }) => {
          event.preventDefault()
          const field = (el as HTMLFormElement).elements.namedItem(
            "comment"
          ) as HTMLInputElement
          if (api.say(field.value.trim())) {
            field.value = ""
          }
        },
      },
    }),
  }),
})

const parts = createParts(livestream, {
  root: "section",
  play: "button",
  chat: "div",
  jump: "button",
  composer: "form",
})

const Livestream = parts.Root

const LivestreamPlay = parts.Play

const LivestreamChat = parts.Chat

const LivestreamJump = parts.Jump

const LivestreamComposer = parts.Composer

function Example() {
  return (
    <Livestream aria-label="Sourdough at Home, live stream">
      {({ comments, live, fresh, away }) => (
        <div data-slot="livestream-layout">
          <div data-slot="livestream-video">
            <div>
              <strong>Sourdough at Home</strong>
              <span>with Nora</span>
            </div>
            <WheatIcon aria-hidden="true" />
            <div>
              <LivestreamPlay
                render={<Button data-size="sm" data-shape="round" />}
              >
                {live ? (
                  <PauseIcon aria-hidden="true" />
                ) : (
                  <PlayIcon aria-hidden="true" />
                )}
              </LivestreamPlay>
              <span data-slot="badge">{live ? "Live" : "Paused"}</span>
              <span>1,204 watching</span>
            </div>
          </div>
          <div data-slot="livestream-side">
            <div data-slot="livestream-view">
              <LivestreamChat aria-label="Live chat">
                {comments.map((comment) => (
                  <div key={comment.id} data-slot="livestream-comment">
                    <strong>{comment.name}</strong> {comment.text}
                  </div>
                ))}
              </LivestreamChat>
              {away && (
                <LivestreamJump
                  render={
                    <Button
                      data-size="sm"
                      data-shape="round"
                      data-variant={fresh ? "solid" : undefined}
                    />
                  }
                >
                  {fresh === 0
                    ? "Back to Latest"
                    : fresh === 1
                      ? "1 New Comment"
                      : `${fresh} New Comments`}
                </LivestreamJump>
              )}
            </div>
            <LivestreamComposer>
              <Input
                name="comment"
                aria-label="Comment"
                placeholder="Say something"
                autoComplete="off"
                enterKeyHint="send"
              />
              <Button type="submit" aria-label="Send comment">
                <SendIcon aria-hidden="true" />
              </Button>
            </LivestreamComposer>
          </div>
        </div>
      )}
    </Livestream>
  )
}

export { Example }
