<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity'

  import Sun from '~icons/ph/sun-bold'
  import Moon from '~icons/ph/moon-bold'

  const system = new MediaQuery('(prefers-color-scheme: dark)')

  // unset until the user picks one; app.html restores the saved choice before first paint
  let theme = $state(document.documentElement.dataset.theme)
  let dark = $derived(theme ? theme === 'dark' : system.current)
  let label = $derived(`Switch to ${dark ? 'light' : 'dark'} mode`)

  function toggle() {
    theme = dark ? 'light' : 'dark'
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
  }
</script>

<button onclick={toggle} title={label} aria-label={label}>
  {#if dark}
    <Sun />
  {:else}
    <Moon />
  {/if}
</button>
