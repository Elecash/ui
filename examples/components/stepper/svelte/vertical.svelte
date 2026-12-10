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
  import { useLog } from "../../../shared/svelte/log"

  const steps = [
    { value: "account", title: "Account", description: "Your name and email" },
    {
      value: "workspace",
      title: "Workspace",
      description: "Name it and pick a region",
      completed: true,
    },
    { value: "invite", title: "Invite", description: "Bring your team" },
    {
      value: "billing",
      title: "Billing",
      description: "Not on the free plan",
      disabled: true,
    },
  ]

  const log = useLog()
  const stepper = createStepperController()
  let value = $state<string | null>("account")
</script>

<div data-slot="stack">
  <div data-slot="controls">
    <button type="button" onclick={() => stepper.setValue("invite")}>
      Skip to Invite
    </button>
  </div>
  <Stepper
    bind:value
    aria-label="Setup"
    orientation="vertical"
    loop={false}
    controller={stepper}
    onValueChange={(next, details) => log(`value: ${next} (${details.reason})`)}
  >
    <StepperList>
      {#each steps as step, index (step.value)}
        <StepperItem
          value={step.value}
          completed={step.completed}
          disabled={step.disabled}
        >
          <StepperTrigger>
            <StepperIndicator>{index + 1}</StepperIndicator>
          </StepperTrigger>
          <StepperTitle>{step.title}</StepperTitle>
          <StepperDescription>{step.description}</StepperDescription>
          {#if index < steps.length - 1}
            <StepperSeparator />
          {/if}
        </StepperItem>
      {/each}
    </StepperList>
    {#each steps as step (step.value)}
      <StepperPanel value={step.value}>{step.title} settings.</StepperPanel>
    {/each}
    <div data-slot="row">
      <StepperPrevious>Back</StepperPrevious>
      <StepperNext data-variant="solid">Next</StepperNext>
    </div>
  </Stepper>
</div>
