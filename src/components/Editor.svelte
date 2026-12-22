<script lang="ts">
  import CodeMirror from 'svelte-codemirror-editor'
  import { javascript } from '@codemirror/lang-javascript'
  import { css } from '@codemirror/lang-css'
  import { html } from '@codemirror/lang-html'
  import { classHighlighter } from '@lezer/highlight'

  import { yCollab, yUndoManagerKeymap } from 'y-codemirror.next'

  import { editor, repls, preview, session } from '#lib/state/index.ts'
  import { files } from '#lib/collab/doc.ts'

  import FileTree from './fileTree/FileTree.svelte'

  $effect(() => {
    const currentRepl = repls.getCurrentRepl()
    if (currentRepl) {
      if (editor.currentFilePath) {
        const content = repls.getFileContentInCurrentRepl(editor.currentFilePath)
        if (content !== undefined) {
          editor.value = content
        }
      }
    }
  })

  // in a live session the editor is bound to the shared text instead of the stored value
  const sharedText = $derived(
    session.doc && files(session.doc).get(editor.currentFilePath.join('/'))
  )
  const collab = $derived(
    sharedText && session.awareness ? [yCollab(sharedText, session.awareness)] : undefined
  )

  $effect(() => {
    session.awareness?.setLocalStateField('file', editor.currentFilePath.join('/'))
  })

  const language = $derived(() => {
    if (editor.currentFilePath) {
      const filename = editor.currentFilePath[editor.currentFilePath.length - 1]
      if (filename.endsWith('.js')) {
        return javascript()
      } else if (filename.endsWith('.css')) {
        return css()
      } else if (filename.endsWith('.html')) {
        return html()
      }
    }
    return undefined
  })

  // emits the .tok-* classes that @teach-stack/css colors
  const syntaxHighlighting = { highlighter: classHighlighter }
</script>

<div class="editor">
  <FileTree />
  {#if sharedText && collab}
    {#key sharedText}
      <!-- history is off because undo must only undo your own edits -->
      <CodeMirror
        value={sharedText.toString()}
        extensions={collab}
        keybindings={yUndoManagerKeymap}
        history={false}
        onready={(view) => (editor.view = view)}
        lang={language()}
        {syntaxHighlighting}
        class="code"
        styles={{
          '&': {
            height: '100%',
            fontSize: '18px',
          },
        }}
      />
    {/key}
  {:else}
    <CodeMirror
      bind:value={editor.value}
      onready={(view) => (editor.view = view)}
      onchange={(val) => {
        repls.updateFileInCurrentRepl(editor.currentFilePath!, val)
        preview.refresh()
      }}
      readonly={editor.readOnly}
      lang={language()}
      {syntaxHighlighting}
      class="code"
      styles={{
        '&': {
          height: '100%',
          fontSize: '18px',
        },
      }}
    />
  {/if}
</div>

<style>
  .editor {
    display: grid;
    grid-template-columns: 1fr 3fr;
    gap: var(--pad-s);
    overflow: hidden;
  }

  .editor :global(.code) {
    min-width: 0;
    min-height: 0;
  }

  @media (width >= 768px) {
    .editor {
      grid-template-columns: 300px 1fr;
    }
  }
</style>
