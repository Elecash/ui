<script lang="ts">
  import {
    Stepper,
    StepperDescription,
    StepperIndicator,
    StepperItem,
    StepperList,
    StepperNext,
    StepperPanel,
    StepperPrevious,
    StepperSeparator,
    StepperTitle,
    StepperTrigger,
    createStepperController,
  } from "@ui-sdk/svelte/stepper"
  import {
    stepperFixture as f,
    stepperOptions,
  } from "tests/fixtures/stepper.ts"

  const controller = createStepperController()
  const { options, completed, disabled } = stepperOptions()
  let changes = $state<string[]>([])
</script>

<div class="fixture">
  <button>Before</button>
  <Stepper
    class="stepper"
    aria-label={f.label}
    {controller}
    onValueChange={(value, details) =>
      (changes = [...changes, `${value}:${details.reason}`])}
    {...options}
  >
    <StepperList>
      {#each f.steps as step, index (step.value)}
        <StepperItem
          value={step.value}
          completed={completed.includes(step.value)}
          disabled={disabled.includes(step.value)}
        >
          <StepperTrigger>
            <StepperIndicator>{index + 1}</StepperIndicator>
          </StepperTrigger>
          <StepperTitle>{step.title}</StepperTitle>
          <StepperDescription>{step.description}</StepperDescription>
          {#if index < f.steps.length - 1}
            <StepperSeparator />
          {/if}
        </StepperItem>
      {/each}
    </StepperList>
    {#each f.steps as step (step.value)}
      <StepperPanel value={step.value}>{step.title} form</StepperPanel>
    {/each}
    <StepperPrevious>Back</StepperPrevious>
    <StepperNext>Next</StepperNext>
  </Stepper>
  <button>After</button>
  <button onclick={() => controller.setValue("review")}>Go to Review</button>
  <output data-testid="changes">{changes.join(" ")}</output>
</div>
