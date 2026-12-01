# Accessibility

UI SDK gives the components you build keyboard navigation, focus management and the ARIA roles, names and states they need. Components follow the [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/) pattern where there is one, work right to left and render the same attributes on the server.

## Check Your Components

`@ui-sdk/core/testing` checks a rendered widget against its pattern: roles, names, states, references between parts and keys. [Testing](https://ui-sdk.dev/docs/core/testing) shows how. Each component's page ends with an Accessibility section that says what it does and how to label it.

## Report a Barrier

If something you built with UI SDK can't be reached or understood with a keyboard, a screen reader or other assistive technology, [open a bug report](https://github.com/vercel-labs/ui/issues/new?template=bug-report.yml). Say which component, framework, browser and assistive technology you used, and what you expected to happen.
