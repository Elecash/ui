<script lang="ts">
  import {
    Menu,
    MenuArrow,
    MenuContent,
    MenuItem,
    MenuTrigger,
  } from "@ui-sdk/svelte/menu"
  import {
    menuArrowContentOptions,
    menuArrowFixture,
    menuArrowOptions,
  } from "tests/fixtures/menu-arrow.ts"
</script>

<div class="fixture">
  <button>Before</button>
  <Menu {...menuArrowOptions()}>
    <MenuTrigger>{menuArrowFixture.trigger}</MenuTrigger>
    <MenuContent class="popup" {...menuArrowContentOptions()}>
      <MenuArrow class="arrow" />
      {#each menuArrowFixture.items as item (item)}
        <MenuItem class="item" value={item}>{item}</MenuItem>
      {/each}
    </MenuContent>
  </Menu>
  <button>After</button>
</div>
