<script lang="ts">
  import { CheckIcon } from "@lucide/svelte"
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
  } from "@ui-sdk/svelte/stepper"

  const steps = [
    {
      value: "address",
      title: "Address",
      description: "Where it ships",
      content: "Enter the shipping address.",
    },
    {
      value: "shipping",
      title: "Shipping",
      description: "How fast it comes",
      content: "Choose standard or express delivery.",
    },
    {
      value: "payment",
      title: "Payment",
      description: "How you pay",
      content: "Add a card or pay on delivery.",
    },
    {
      value: "review",
      title: "Review",
      description: "Check and place it",
      content: "Check the order, then place it.",
    },
  ]
</script>

<Stepper aria-label="Checkout">
  <StepperList>
    {#each steps as step, index (step.value)}
      <StepperItem value={step.value}>
        <StepperTrigger>
          <StepperIndicator>
            <span>{index + 1}</span>
            <CheckIcon aria-hidden="true" />
          </StepperIndicator>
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
    <StepperPanel value={step.value} keepMounted>{step.content}</StepperPanel>
  {/each}
  <div data-slot="row">
    <StepperPrevious>Back</StepperPrevious>
    <StepperNext data-variant="solid">Next</StepperNext>
  </div>
</Stepper>
