<script lang="ts">
  import { closeOnOutsideClick } from '#lib/dialog.ts'

  let dialog: HTMLDialogElement | undefined

  $effect(() => {
    if (typeof window !== 'undefined' && dialog !== undefined) {
      const dismissed = JSON.parse(localStorage.getItem('welcomeDismissed') ?? 'false')
      // someone arriving by invite link gets the join dialog; the welcome waits for a later visit
      const invited = new URLSearchParams(location.search).has('join')
      if (!dismissed && !invited) {
        dialog.showModal()
      }
    }
  })
</script>

<dialog
  bind:this={dialog}
  onclose={() => localStorage.setItem('welcomeDismissed', 'true')}
  {@attach closeOnOutsideClick}
>
  <div class="stack">
    <h5>Welcome to WebREPL</h5>

    <p>WebREPL is a web-based HTML/CSS/JS environment that runs entirely in your browser.</p>

    <div class="stack">
      <h6>Key Features:</h6>
      <ul>
        <li>Write and execute HTML/CSS/JS code instantly</li>
        <li>Multiple REPL sessions with persistent storage</li>
        <li>Share code snippets via URL</li>
        <li>Collaborate with others in real-time using peer-to-peer technology</li>
        <li><strong>No login, no tracking</strong> - share your code as you see fit</li>
      </ul>
    </div>

    <div class="flex">
      <button class="primary" onclick={() => dialog?.close()}> Get Started </button>
    </div>
  </div>
</dialog>

<style>
  dialog {
    h5 {
      text-align: center;
    }

    .flex:last-child {
      justify-content: end;
    }
  }
</style>
