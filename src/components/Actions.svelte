<svelte:options runes={true} />

<script lang="ts">
  import { terminal } from '#lib/state/index.ts'

  import Share from './Share.svelte'

  import RightOutline from '~icons/ph/caret-right-bold'
  import LeftOutline from '~icons/ph/caret-left-bold'
  import MinimiseOutline from '~icons/ph/arrows-in-simple-bold'
  import ExpandOutline from '~icons/ph/arrows-out-simple-bold'
</script>

<div class="actions">
  <div>
    <button
      title={`${terminal.expanded ? 'Shrink' : 'Expand'} Output`}
      aria-label={`${terminal.expanded ? 'shrink' : 'expand'} code output`}
      aria-details="toggle expanded code output"
      aria-pressed={terminal.expanded}
      onclick={() => {
        terminal.expanded = !terminal.expanded
        setTimeout(() => {
          terminal.resize()
        }, 250)
      }}
    >
      {#if terminal.expanded}
        <RightOutline />
      {:else}
        <LeftOutline />
      {/if}
    </button>
    <button
      title={`${terminal.fullWidth ? 'Exit' : 'Enter'} Full Width Mode`}
      aria-label={`${terminal.fullWidth ? 'exit' : 'enter'} full width terminal mode`}
      aria-details="toggle full width terminal"
      aria-pressed={terminal.fullWidth}
      onclick={() => {
        terminal.fullWidth = !terminal.fullWidth
        setTimeout(() => {
          terminal.resize()
        }, 250)
      }}
    >
      {#if terminal.fullWidth}
        <MinimiseOutline />
      {:else}
        <ExpandOutline />
      {/if}
    </button>
  </div>
  <Share />
</div>

<style>
  .actions {
    grid-area: actions;
    display: flex;
    justify-content: space-between;
    align-items: center;

    div {
      display: flex;
      align-items: center;
    }

    > div:first-child {
      gap: var(--pad-m);

      button {
        padding-inline: var(--pad-s);
      }
    }
  }
</style>
