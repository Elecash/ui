<script lang="ts" module>
  type Step = { value: string; completed: boolean; disabled: boolean }
  export type StepperApp = {
    steps: Step[]
    get: () => string | null
    set: (value: string | null) => void
  }
</script>

<script lang="ts">
  import {
    Stepper,
    StepperItem,
    StepperList,
    StepperNext,
    StepperPanel,
    StepperPrevious,
    StepperTitle,
    StepperTrigger,
  } from "../../src/stepper"

  let {
    api = $bindable(),
    bound = false,
    keep = false,
  }: { api?: StepperApp; bound?: boolean; keep?: boolean } = $props()

  let steps = $state<Step[]>([
    { value: "a", completed: false, disabled: false },
    { value: "b", completed: false, disabled: false },
    { value: "c", completed: false, disabled: false },
  ])
  let value = $state<string | null>("a")

  api = {
    get steps() {
      return steps
    },
    set steps(v) {
      steps = v
    },
    get: () => value,
    set: (next) => (value = next),
  }
</script>

{#snippet body()}
  <StepperList>
    {#each steps as step (step.value)}
      <StepperItem
        value={step.value}
        completed={step.completed}
        disabled={step.disabled}
      >
        <StepperTrigger>{step.value}</StepperTrigger>
        <StepperTitle>{step.value.toUpperCase()}</StepperTitle>
      </StepperItem>
    {/each}
  </StepperList>
  {#each steps as step (step.value)}
    <StepperPanel value={step.value} keepMounted={keep}
      >{step.value} panel</StepperPanel
    >
  {/each}
  <StepperPrevious>Back</StepperPrevious>
  <StepperNext>Next</StepperNext>
{/snippet}

{#if bound}
  <Stepper bind:value>{@render body()}</Stepper>
{:else}
  <Stepper>{@render body()}</Stepper>
{/if}
