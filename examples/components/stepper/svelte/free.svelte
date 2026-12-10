<script lang="ts">
  import {
    Stepper,
    StepperIndicator,
    StepperItem,
    StepperList,
    StepperPanel,
    StepperSeparator,
    StepperTitle,
    StepperTrigger,
  } from "@ui-sdk/svelte/stepper"

  const steps = [
    { value: "basics", title: "Basics" },
    { value: "details", title: "Details" },
    { value: "media", title: "Media" },
    { value: "publish", title: "Publish" },
  ]
</script>

<Stepper aria-label="New listing" linear={false} defaultValue="details">
  <StepperList>
    {#each steps as step, index (step.value)}
      <StepperItem value={step.value}>
        <StepperTrigger>
          <StepperIndicator>{index + 1}</StepperIndicator>
        </StepperTrigger>
        <StepperTitle>{step.title}</StepperTitle>
        {#if index < steps.length - 1}
          <StepperSeparator />
        {/if}
      </StepperItem>
    {/each}
  </StepperList>
  {#each steps as step (step.value)}
    <StepperPanel value={step.value}>{step.title} of the listing.</StepperPanel>
  {/each}
</Stepper>
