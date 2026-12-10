<script setup lang="ts">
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
} from "@ui-sdk/vue/stepper"
import { ref } from "vue"
import { useLog } from "../../../shared/vue/log"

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
const value = ref<string | null>("account")
</script>

<template>
  <div data-slot="stack">
    <div data-slot="controls">
      <button type="button" @click="stepper.setValue('invite')">
        Skip to Invite
      </button>
    </div>
    <Stepper
      v-model="value"
      aria-label="Setup"
      orientation="vertical"
      :loop="false"
      :controller="stepper"
      @value-change="
        (next, details) => log(`value: ${next} (${details.reason})`)
      "
    >
      <StepperList>
        <StepperItem
          v-for="(step, index) in steps"
          :key="step.value"
          :value="step.value"
          :completed="step.completed"
          :disabled="step.disabled"
        >
          <StepperTrigger>
            <StepperIndicator>{{ index + 1 }}</StepperIndicator>
          </StepperTrigger>
          <StepperTitle>{{ step.title }}</StepperTitle>
          <StepperDescription>{{ step.description }}</StepperDescription>
          <StepperSeparator v-if="index < steps.length - 1" />
        </StepperItem>
      </StepperList>
      <StepperPanel v-for="step in steps" :key="step.value" :value="step.value">
        {{ step.title }} settings.
      </StepperPanel>
      <div data-slot="row">
        <StepperPrevious>Back</StepperPrevious>
        <StepperNext data-variant="solid">Next</StepperNext>
      </div>
    </Stepper>
  </div>
</template>
