import * as React from "react"
import { bindPersistentLayer, definePrimitive, isDismissal } from "@ui-sdk/core"
import { Button } from "@ui-sdk/react/button"
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog"
import { Input } from "@ui-sdk/react/input"
import { createParts } from "@ui-sdk/react/primitive"
import { useLog } from "../../shared/react/log"

type Message = { from: string; text: string }

const welcome: Message[] = [
  {
    from: "Ana",
    text: "Hi! I'm Ana from support. Ask me anything about your workspace.",
  },
  { from: "You", text: "Can I get my files back after deleting it?" },
  {
    from: "Ana",
    text: "Yes, a deleted workspace can be restored for 30 days.",
  },
]

const support = definePrimitive({
  name: "support",
  state: () => ({ messages: welcome }),
  api: (context) => {
    const { store } = context
    return {
      send(text: string) {
        store.set({
          messages: [
            ...store.get().messages,
            { from: "You", text },
            { from: "Ana", text: "Thanks! Let me look into that for you." },
          ],
        })
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { messages: Message[] }>({
      state: (state) => ({ messages: state.messages }),
    }),
    chat: slot({
      bind: (el) => bindPersistentLayer(el),
    }),
    form: slot({
      on: {
        submit: (event, { el, api }) => {
          event.preventDefault()
          const form = el as HTMLFormElement
          const text = String(new FormData(form).get("message")).trim()
          if (text) {
            api.send(text)
            form.reset()
          }
        },
      },
    }),
  }),
})

const parts = createParts(support, {
  root: "div",
  chat: "section",
  form: "form",
})

const Support = parts.Root

const SupportChat = parts.Chat

const SupportForm = parts.Form

function Example() {
  const log = useLog()
  return (
    <Support>
      {({ messages }) => (
        <>
          <div data-slot="stack">
            <h3>Workspace</h3>
            <dl>
              <dt>Name</dt>
              <dd>Design studio</dd>
              <dt>Plan</dt>
              <dd>Team, 8 seats</dd>
              <dt>Projects</dt>
              <dd>12</dd>
            </dl>
            <Dialog
              modal
              onOpenChange={(open, details) => {
                if (!open) {
                  log(
                    isDismissal(details.reason)
                      ? `Dismissed by ${details.reason}`
                      : `Closed with ${details.returnValue ?? details.reason}`
                  )
                }
              }}
            >
              <DialogTrigger data-variant="destructive" data-size="sm">
                Delete Workspace
              </DialogTrigger>
              <DialogBackdrop />
              <DialogContent inline>
                <div data-slot="stack">
                  <DialogTitle>Delete this workspace?</DialogTitle>
                  <DialogDescription>
                    Its projects and files go away for everyone on the team.
                  </DialogDescription>
                </div>
                <div data-slot="row">
                  <DialogClose value="cancel">Cancel</DialogClose>
                  <DialogClose value="delete" data-variant="destructive">
                    Delete
                  </DialogClose>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          <SupportChat aria-label="Support chat">
            <header>
              <strong>Support</strong>
              <span data-slot="hint">Ana is online</span>
            </header>
            <div role="log" aria-label="Messages">
              <div>
                {messages.map((message, index) => (
                  <p key={index} data-from={message.from}>
                    {message.text}
                  </p>
                ))}
              </div>
            </div>
            <SupportForm>
              <Input
                name="message"
                aria-label="Message"
                placeholder="Write a message"
                autoComplete="off"
              />
              <Button type="submit" data-size="sm">
                Send
              </Button>
            </SupportForm>
          </SupportChat>
        </>
      )}
    </Support>
  )
}

export { Example }
