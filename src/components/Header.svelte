<script lang="ts">
  import { editor, session } from '#lib/state/index.ts'
  import { page } from '$app/state'

  import Switcher from './header/Switcher.svelte'
  import Name from './header/Name.svelte'
  import ThemeToggle from './header/ThemeToggle.svelte'

  import GithubLogo from '~icons/ph/github-logo-bold'

  let sharedName = $derived(page.url.searchParams.get('name'))
</script>

<header>
  <div class="flex">
    <div class="app-name">
      <h5>WebREPL</h5>
      <small>v{PKG.version}</small>
    </div>
    {#if !editor.readOnly}
      <div class="seperator">/</div>
      <Name />
      <!-- a live session is tied to one REPL -->
      {#if !session.role}
        <Switcher />
      {/if}
    {:else if sharedName}
      <div class="seperator">/</div>
      <span class="shared-name">
        {sharedName}
      </span>
    {/if}
  </div>
  <div class="flex">
    <ThemeToggle />
    <a
      href="https://github.com/justinforlenza/webrepl"
      target="_blank"
      aria-label="view source code"
      title="View Source Code"
      class="btn"
    >
      <GithubLogo />
    </a>
  </div>
</header>

<style>
  header {
    grid-area: header;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-inline: var(--pad-s);
    /* not overflow: hidden, that would clip the buttons' focus rings */
    min-width: 0;
    gap: var(--pad-s);

    > div:first-child {
      align-items: center;
      min-width: 0;
    }

    > div:last-child {
      gap: var(--pad-s);
    }

    /* library sets svg max-width: 100%, so a squeezed button would shrink its icon */
    > div > :global(button),
    .btn {
      flex-shrink: 0;
      padding-inline: var(--pad-s);
    }

    .shared-name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .app-name {
      display: flex;
      flex-direction: column;
      align-items: center;
      h5 {
        line-height: var(--lh-s);
      }
      small {
        font-family: var(--font-mono);
        color: var(--ink-muted);
      }
    }

    .seperator {
      color: var(--ink-muted);
      scale: 1.5;
    }
  }
</style>
