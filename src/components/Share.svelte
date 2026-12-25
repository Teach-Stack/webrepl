<script lang="ts">
  import { goto } from '$app/navigation'
  import { page } from '$app/state'

  import { closeOnOutsideClick } from '#lib/dialog.ts'
  import { utoa } from '#lib/encoding.ts'
  import { editor, repls, session } from '#lib/state/index.ts'

  import LinkIcon from '~icons/ph/link-bold'

  let joinId = $derived(page.url.searchParams.get('join'))
  let joinToken = $derived(page.url.searchParams.get('token') ?? '')

  let name = $state(localStorage.getItem('collabName') ?? '')
  let open = $state(false)
  let dialog: HTMLDialogElement

  // opened from an invite link, before joining
  let joining = $derived(joinId !== null && !session.role && !editor.readOnly)

  $effect(() => {
    if (open) dialog.showModal()
    else dialog.close()
  })

  // an invite link or a message about the session needs the user's attention
  $effect(() => {
    if (!editor.readOnly && ((joinId && !session.role) || session.notice)) open = true
  })

  // once a guest is in, get out of the way
  $effect(() => {
    if (session.role === 'guest' && !session.connecting) open = false
  })

  // a finished session's invite link is spent; drop it so a reload doesn't offer it again
  $effect(() => {
    if (joinId && !session.role && session.notice) goto(page.url.pathname, { replaceState: true })
  })

  function start() {
    const trimmed = name.trim()
    if (!trimmed) return
    localStorage.setItem('collabName', trimmed)
    if (joinId) session.join(joinId, joinToken, trimmed)
    else session.host(trimmed)
  }

  function copyReadOnlyLink() {
    const currentRepl = repls.readOnlyRepl ?? repls.getCurrentRepl()
    if (!currentRepl) {
      console.error('[webrepl:shareCode] no current repl to share')
      return
    }
    const url = new URL(page.url.pathname, page.url.origin)
    url.searchParams.set('code', utoa(JSON.stringify(currentRepl.code)))
    url.searchParams.set('name', currentRepl.name)
    copyLink(url.toString())
  }

  function copyLink(link: string) {
    navigator.clipboard.writeText(link)
    alert('Link Copied')
  }
</script>

<button class="primary" onclick={() => (open = true)}>
  <LinkIcon />
  {session.role ? `Live · ${session.participants.length}` : 'Share'}
</button>

<dialog bind:this={dialog} onclose={() => (open = false)} {@attach closeOnOutsideClick}>
  <div class="stack">
    <h5>{joining ? 'Join session' : 'Share'}</h5>

    {#if session.notice}
      <p role="status" class="primary alert">{session.notice}</p>
    {/if}

    {#if !joining && !session.connecting}
      <div class="split">
        <div>
          <h6>Read-only link</h6>
          <p>Anyone with the link gets a snapshot of this REPL that they can save as their own.</p>
        </div>
        <button onclick={copyReadOnlyLink} disabled={!repls.ready}>Copy link</button>
      </div>
    {/if}

    {#if editor.readOnly}
      <div class="cluster end">
        <button onclick={() => (open = false)}>Close</button>
      </div>
    {:else if !session.role}
      {#if !joining}
        <hr />
        <h6>Live session</h6>
      {/if}
      <p>
        {#if joinId}
          You've been invited to edit a website together. Its code runs in your preview, so only
          join people you trust.
        {:else}
          Invite others to edit this REPL with you, live. The session lasts while this tab stays
          open.
        {/if}
      </p>
      <div>
        <label for="collabName">Your name</label>
        <input
          id="collabName"
          type="text"
          bind:value={name}
          onkeydown={(e) => e.key === 'Enter' && start()}
        />
      </div>
      <div class="cluster end">
        <button onclick={() => (open = false)}>Cancel</button>
        <button class="primary" onclick={start} disabled={!name.trim() || !repls.ready}>
          {joinId ? 'Join' : 'Start session'}
        </button>
      </div>
    {:else if session.connecting}
      <p role="status">Connecting…</p>
      <div class="cluster end">
        <button onclick={() => session.leave()}>Cancel</button>
      </div>
    {:else}
      <hr />
      <h6>Live session</h6>
      {#if session.role === 'host'}
        <div>
          <label for="collabLink">Invite link</label>
          <div class="flex">
            <input id="collabLink" type="text" readonly value={session.link} />
            <button class="primary" onclick={() => copyLink(session.link)}>Copy</button>
          </div>
        </div>
      {/if}

      <ul class="no-list stack">
        {#each session.participants as p (p.id)}
          <li class="split">
            <span class="cluster">
              <span class="circle" style:--size="0.75em" style:background-color={p.color}></span>
              {p.name}{p.self ? ' (you)' : ''}
              {#if p.file}
                <span class="tag">{p.file}</span>
              {/if}
            </span>
            {#if session.role === 'host' && !p.self}
              <button
                class="error sm"
                onclick={() => session.kick(p.id)}
                title="Remove from the session. The invite link changes, so they can't rejoin with the old one."
              >
                Remove
              </button>
            {/if}
          </li>
        {/each}
      </ul>

      <div class="cluster end">
        <button onclick={() => (open = false)}>Close</button>
        <button
          class="error"
          onclick={() =>
            session.leave(
              session.role === 'host'
                ? ''
                : 'You left the session. Your copy is saved in your REPLs.'
            )}
        >
          {session.role === 'host' ? 'End session' : 'Leave'}
        </button>
      </div>
    {/if}
  </div>
</dialog>

<style>
  hr {
    border: var(--border-1);
    width: 100%;
  }

  .split button {
    flex-shrink: 0;
  }

  .end {
    justify-content: end;
  }

  /* the library's bottom margin would push the input out of line with the button */
  .flex input {
    margin: 0;
  }

  ul {
    --layout-gap: var(--pad-s);
  }

  li .cluster {
    --layout-gap: var(--pad-s);
  }
</style>
