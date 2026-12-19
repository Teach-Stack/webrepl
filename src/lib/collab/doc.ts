import * as Y from 'yjs'

import type { Directory } from '../db'

// A shared REPL is a flat map of path -> text. Folders are keys ending in '/',
// so empty folders survive the round trip.
export const files = (doc: Y.Doc) => doc.getMap<Y.Text>('files')
export const meta = (doc: Y.Doc) => doc.getMap<string>('meta')

export function treeToDoc(root: Directory, doc: Y.Doc) {
  const walk = (dir: Directory, prefix: string) => {
    for (const child of dir.children) {
      if ('children' in child) {
        files(doc).set(`${prefix}${child.name}/`, new Y.Text())
        walk(child, `${prefix}${child.name}/`)
      } else {
        files(doc).set(prefix + child.name, new Y.Text(child.content))
      }
    }
  }
  doc.transact(() => walk(root, ''))
}

export function docToTree(doc: Y.Doc): Directory {
  const root: Directory = { name: 'root', children: [] }
  for (const [path, text] of files(doc)) {
    const parts = path.split('/')
    const fileName = parts.pop() // '' for a folder key
    let dir = root
    for (const part of parts) {
      let next = dir.children.find((c): c is Directory => 'children' in c && c.name === part)
      if (!next) {
        next = { name: part, children: [] }
        dir.children.push(next)
      }
      dir = next
    }
    if (fileName) dir.children.push({ name: fileName, content: text.toString() })
  }
  return root
}

export function addFile(doc: Y.Doc, path: string[], content: string) {
  const key = path.join('/')
  // replacing an existing Y.Text would throw away everyone's edits to it
  if (!files(doc).has(key)) files(doc).set(key, new Y.Text(content))
}

export function addFolder(doc: Y.Doc, path: string[]) {
  const key = `${path.join('/')}/`
  if (!files(doc).has(key)) files(doc).set(key, new Y.Text())
}

export function removePath(doc: Y.Doc, path: string[]) {
  const key = path.join('/')
  doc.transact(() => {
    // copy the keys: deleting while iterating the live map skips entries
    for (const k of Array.from(files(doc).keys())) {
      if (k === key || k.startsWith(`${key}/`)) files(doc).delete(k)
    }
  })
}
