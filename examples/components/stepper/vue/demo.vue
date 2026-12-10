<script setup lang="ts">
import { CheckIcon } from "@lucide/vue"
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
} from "@ui-sdk/vue/stepper"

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

<template>
  <Stepper aria-label="Checkout">
    <StepperList>
      <StepperItem
        v-for="(step, index) in steps"
        :key="step.value"
        :value="step.value"
      >
        <StepperTrigger>
          <StepperIndicator>
            <span>{{ index + 1 }}</span>
            <CheckIcon aria-hidden="true" />
          </StepperIndicator>
        </StepperTrigger>
        <StepperTitle>{{ step.title }}</StepperTitle>
        <StepperDescription>{{ step.description }}</StepperDescription>
        <StepperSeparator v-if="index < steps.length - 1" />
      </StepperItem>
    </StepperList>
    <StepperPanel
      v-for="step in steps"
      :key="step.value"
      :value="step.value"
      keep-mounted
    >
      {{ step.content }}
    </StepperPanel>
    <div data-slot="row">
      <StepperPrevious>Back</StepperPrevious>
      <StepperNext data-variant="solid">Next</StepperNext>
    </div>
  </Stepper>
</template>
