<script lang="ts">
  import {
    Dialog,
    DialogBackdrop,
    DialogClose,
    DialogContent,
    DialogTitle,
  } from "@ui-sdk/svelte/dialog"
  import { Field, FieldLabel } from "@ui-sdk/svelte/field"
  import { Input } from "@ui-sdk/svelte/input"
  import {
    shortcuts,
    useShortcut,
    useShortcutHint,
  } from "@ui-sdk/svelte/shortcuts"

  let tasks = $state(["Renew the domain", "Reply to Ada"])
  let open = $state(false)
  let form: HTMLFormElement | undefined = $state()
  const submitHint = useShortcutHint("mod+enter")

  $effect(() => () => shortcuts.setScope("tasks", false))

  useShortcut("c", () => (open = true), {
    scope: "tasks",
    description: "New task",
  })
  useShortcut("mod+enter", () => form?.requestSubmit(), {
    layer: () => form,
    description: "Add the task",
  })

  const add = (event: SubmitEvent & { currentTarget: HTMLFormElement }) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    tasks.push(String(data.get("title")))
    open = false
  }
</script>

<div
  data-slot="todo"
  onfocusin={() => shortcuts.setScope("tasks", true)}
  onfocusout={() => shortcuts.setScope("tasks", false)}
>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <ul aria-label="Tasks" tabindex="0" data-slot="list">
    {#each tasks as task, index (index)}
      <li>{task}</li>
    {/each}
  </ul>
  <button type="button" aria-keyshortcuts="C" onclick={() => (open = true)}>
    New Task
    <kbd aria-hidden="true" data-slot="kbd">C</kbd>
  </button>
  <Dialog bind:open>
    <DialogBackdrop />
    <DialogContent>
      <DialogTitle>New task</DialogTitle>
      <form bind:this={form} data-slot="stack" onsubmit={add}>
        <Field>
          <FieldLabel>Title</FieldLabel>
          <Input name="title" required placeholder="Book flights" />
        </Field>
        <Field>
          <FieldLabel>Notes</FieldLabel>
          <textarea name="notes" rows={3}></textarea>
        </Field>
        <div data-slot="row">
          <DialogClose>Cancel</DialogClose>
          <button
            data-variant="solid"
            type="submit"
            aria-keyshortcuts={submitHint.ariaKeyshortcuts}
          >
            Add Task
            <kbd aria-hidden="true" data-slot="kbd">{submitHint.text}</kbd>
          </button>
        </div>
      </form>
    </DialogContent>
  </Dialog>
</div>
