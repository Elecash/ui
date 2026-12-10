<script setup lang="ts">
import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperPanel,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from "@ui-sdk/vue/stepper"

const steps = [
  { value: "basics", title: "Basics" },
  { value: "details", title: "Details" },
  { value: "media", title: "Media" },
  { value: "publish", title: "Publish" },
]
</script>

<template>
  <Stepper aria-label="New listing" :linear="false" default-value="details">
    <StepperList>
      <StepperItem
        v-for="(step, index) in steps"
        :key="step.value"
        :value="step.value"
      >
        <StepperTrigger>
          <StepperIndicator>{{ index + 1 }}</StepperIndicator>
        </StepperTrigger>
        <StepperTitle>{{ step.title }}</StepperTitle>
        <StepperSeparator v-if="index < steps.length - 1" />
      </StepperItem>
    </StepperList>
    <StepperPanel v-for="step in steps" :key="step.value" :value="step.value">
      {{ step.title }} of the listing.
    </StepperPanel>
  </Stepper>
</template>
