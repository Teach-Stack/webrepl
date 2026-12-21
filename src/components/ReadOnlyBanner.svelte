<script lang="ts">
  import { goto } from '$app/navigation'
  import { page } from '$app/state'

  import { repls, editor } from '#lib/state/index.ts'
  import { atou } from '#lib/encoding.ts'

  import InfoIcon from '~icons/ph/info-bold'

  let sharedName = $derived(page.url.searchParams.get('name'))

  let sharedRepl = $derived(page.url.searchParams.get('code'))

  async function saveAsNew() {
    if (!repls.ready || sharedRepl === null) return

    const decoded = atou(sharedRepl)
    const codeObj = JSON.parse(decoded)

    const id = await repls.create({
      name: sharedName ?? 'Untitled',
      code: codeObj,
    })
    await repls.setCurrentId(id)
    editor.readOnly = false
    goto('/')
  }
</script>

{#if editor.readOnly}
  <div class="primary alert split">
    <InfoIcon />
    <div>
      <p><strong>Read Only Mode</strong></p>
      <p class="fs-xs">You are viewing a shared REPL, save a copy to make changes</p>
    </div>
    <button onclick={saveAsNew}> Save </button>
  </div>
{/if}

<style>
  .alert {
    grid-area: banner;

    > :global(svg) {
      flex-shrink: 0;
      color: light-dark(var(--ink), var(--alert-accent));
    }

    > div {
      flex: 1;
    }
  }
</style>
