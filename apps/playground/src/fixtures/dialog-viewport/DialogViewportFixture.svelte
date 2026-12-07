<script lang="ts">
  import {
    Dialog,
    DialogBackdrop,
    DialogClose,
    DialogContent,
    DialogTitle,
    DialogTrigger,
    DialogViewport,
  } from "@ui-sdk/svelte/dialog"
  import {
    dialogViewportContentOptions,
    dialogViewportFixture,
    dialogViewportOptions,
    dialogViewportWrapped,
  } from "tests/fixtures/dialog-viewport.ts"
  import { recordOpenChange } from "../dialog/shared"

  const { nested } = dialogViewportFixture
</script>

{#snippet page()}
  <DialogContent class="dialog-page">
    <DialogTitle class="title">{dialogViewportFixture.title}</DialogTitle>
    <p class="long">{dialogViewportFixture.long}</p>
    <Dialog
      onOpenChange={(open, details) =>
        recordOpenChange("nested", open, details)}
    >
      <DialogTrigger>{nested.trigger}</DialogTrigger>
      <DialogContent class="dialog">
        <DialogTitle class="title">{nested.title}</DialogTitle>
        <DialogClose>{nested.close}</DialogClose>
      </DialogContent>
    </Dialog>
    <DialogClose>{dialogViewportFixture.close}</DialogClose>
  </DialogContent>
{/snippet}

<div class="fixture">
  <button>Before</button>
  <Dialog
    {...dialogViewportOptions()}
    onOpenChange={(open, details) => recordOpenChange("dialog", open, details)}
  >
    <DialogTrigger>{dialogViewportFixture.trigger}</DialogTrigger>
    <DialogBackdrop class="dialog-backdrop" />
    <DialogViewport class="dialog-viewport" {...dialogViewportContentOptions()}>
      {#if dialogViewportWrapped()}
        <div class="dialog-center">{@render page()}</div>
      {:else}
        {@render page()}
      {/if}
    </DialogViewport>
  </Dialog>
  <button>After</button>
</div>
