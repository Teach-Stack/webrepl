<script lang="ts">
  import { editor, repls, session } from '#lib/state/index.ts'

  import type { Directory } from '#lib/db.ts'

  import AddFileDialog from './AddFileDialog.svelte'
  import AddFolderDialog from './AddFolderDialog.svelte'

  import FileIcon from '~icons/ph/file-bold'
  import FileHtml from '~icons/ph/file-html-bold'
  import FileCss from '~icons/ph/file-css-bold'
  import FileJs from '~icons/ph/file-js-bold'
  import FileImage from '~icons/ph/file-image-bold'
  import FilePlus from '~icons/ph/file-plus-bold'
  import FolderIcon from '~icons/ph/folder-bold'
  import FolderOpen from '~icons/ph/folder-open-bold'
  import FolderPlus from '~icons/ph/folder-plus-bold'

  const root = $derived((repls.readOnlyRepl ?? repls.getCurrentRepl())?.code)

  let showAddFileDialog = $state(false)
  let showAddFolderDialog = $state(false)
  let dialogDirectory = $state<string[]>([])

  function openAddFileDialog(directory: string[] = []) {
    dialogDirectory = directory
    showAddFileDialog = true
  }

  function openAddFolderDialog(directory: string[] = []) {
    dialogDirectory = directory
    showAddFolderDialog = true
  }
</script>

{#snippet directory(dir: Directory, parent: string[] = [])}
  {const sortedChildren = $derived(
    dir.children.toSorted((a, b) => {
      // Directories first, then files
      const aIsDir = 'children' in a
      const bIsDir = 'children' in b

      if (aIsDir && !bIsDir) return -1
      if (!aIsDir && bIsDir) return 1

      // Within same type, sort alphabetically by name
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
    })
  )}
  {#each sortedChildren as child}
    {const key = $derived(child.name)}
    {const state = { expanded: true }}
    <li
      role="treeitem"
      aria-selected={editor.currentFilePath.join('/') === [...parent, key].join('/')}
      aria-expanded={state.expanded}
      onclick={() => {
        if ('content' in child) {
          editor.currentFilePath = [...parent, child.name]
        }
      }}
      onkeydown={(e) => {
        if (e.key === 'Enter') {
          if ('content' in child) {
            editor.currentFilePath = [...parent, key]
          }
        }
      }}
    >
      {#if 'content' in child}
        <span class="item">
          {#if key.endsWith('.html')}
            <FileHtml />
          {:else if key.endsWith('.css')}
            <FileCss />
          {:else if key.endsWith('.js')}
            <FileJs />
          {:else if key.endsWith('.jpg') || key.endsWith('.png') || key.endsWith('.gif') || key.endsWith('.svg')}
            <FileImage />
          {:else}
            <FileIcon />
          {/if}
          {key}
          {#each session.participants.filter((p) => !p.self && p.file === [...parent, key].join('/')) as p (p.id)}
            <span
              class="tag"
              style:--tag-fill="color-mix(in oklch, {p.color} 25%, white)"
              style:--tag-accent={p.color}
              title="{p.name} is editing this file"
              aria-label="{p.name} is editing this file"
            >
              {p.name[0]?.toUpperCase()}
            </span>
          {/each}
        </span>
      {:else}
        <span class="item folder">
          <span class="item">
            {#if state.expanded}
              <FolderOpen />
            {:else}
              <FolderIcon />
            {/if}
            {key}
          </span>
          {#if !editor.readOnly}
            <span class="folder-actions">
              <button
                class="unstyled"
                onclick={(e) => {
                  e.stopPropagation()
                  openAddFileDialog([...parent, child.name])
                }}
                title="Add file in this folder"
              >
                <FilePlus />
              </button>
              <button
                class="unstyled"
                onclick={(e) => {
                  e.stopPropagation()
                  openAddFolderDialog([...parent, child.name])
                }}
                title="Add folder in this folder"
              >
                <FolderPlus />
              </button>
            </span>
          {/if}
        </span>
        <ul role="group">
          {@render directory(child, [...parent, child.name])}
        </ul>
      {/if}
    </li>
  {/each}
{/snippet}

<div class="files">
  <div class="files-header">
    <span>Files</span>
    {#if !editor.readOnly}
      <div class="buttons">
        <button onclick={() => openAddFileDialog()} title="Add new file" class="sm">
          <FilePlus />
        </button>
        <button onclick={() => openAddFolderDialog()} title="Create new folder" class="sm">
          <FolderPlus />
        </button>
      </div>
    {/if}
  </div>
  {#if root}
    <ul role="tree">
      {@render directory(root, [])}
    </ul>
  {/if}
</div>

<AddFileDialog bind:open={showAddFileDialog} directory={dialogDirectory} />
<AddFolderDialog bind:open={showAddFolderDialog} directory={dialogDirectory} />

<style>
  .files {
    background-color: var(--surface);
    border-radius: var(--br-m);
    border: var(--border-3);
    overflow: clip;
  }

  .files-header {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    padding: var(--pad-s) var(--pad-l);
    border-bottom: var(--border-3);
    background-color: var(--surface-2);
    font-family: var(--font-heading);
    font-size: 1.25rem;
    font-weight: 700;

    .buttons {
      display: flex;
      gap: var(--pad-xs);

      button {
        flex-shrink: 0;
      }
    }
  }

  ul {
    list-style: none;
    padding: 0;
    padding-inline-start: var(--pad-l);
  }

  ul[role='tree'] {
    display: flex;
    flex-direction: column;
    gap: var(--pad-xs);
    padding: var(--pad-s);
    max-height: 80vh;
    overflow-y: auto;
  }

  li {
    user-select: none;

    &[aria-selected='true'] > .item {
      background-color: var(--mint);
      color: var(--on-fill);
      font-weight: 700;
    }
  }

  .item {
    display: flex;
    align-items: center;
    gap: var(--pad-xs);
    width: 100%;
    padding: var(--pad-xs) var(--pad-s);
    border-radius: var(--br-m);
    cursor: pointer;
    transition: background-color 0.2s var(--ease-smooth);

    &:hover {
      background-color: var(--surface-2);
    }

    :global(svg) {
      flex-shrink: 0;
    }

    .item {
      padding: 0;
      &:hover {
        background-color: transparent;
      }
    }
  }

  /* presence markers sit at the right edge of the row */
  .tag:first-of-type {
    margin-inline-start: auto;
  }

  .folder {
    justify-content: space-between;

    &:hover .folder-actions button {
      opacity: 1;
    }
  }

  .folder-actions {
    display: flex;
    gap: var(--pad-xs);

    button {
      --fl: 0;
      display: inline-flex;
      padding: var(--pad-xs);
      background: none;
      border: 0;
      border-radius: var(--br-s);
      color: inherit;
      cursor: pointer;
      opacity: 0;
      transition: all 0.2s var(--ease-smooth);

      &:hover {
        background-color: var(--surface);
      }

      &:focus-visible {
        opacity: 1;
      }
    }
  }
</style>
