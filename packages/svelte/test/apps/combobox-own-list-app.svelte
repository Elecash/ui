<script lang="ts">
  import { Combobox, ComboboxInput, ComboboxList } from "../../src/combobox"

  const fruits = [
    { value: "apple", label: "Apple" },
    { value: "banana", label: "Banana" },
  ]
</script>

<Combobox items={fruits}>
  <ComboboxInput aria-label="Fruit" />
  <ComboboxList />
</Combobox>
