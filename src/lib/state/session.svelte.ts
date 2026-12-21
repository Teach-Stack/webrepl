import * as Y from 'yjs'
import {
  Awareness,
  applyAwarenessUpdate,
  encodeAwarenessUpdate,
  removeAwarenessStates,
} from 'y-protocols/awareness'
import { Peer, type DataConnection, type PeerOptions } from 'peerjs'
import { nanoid } from 'nanoid'

import { docToTree, files, meta, treeToDoc } from '#lib/collab/doc.ts'
import { peerOptions } from '#lib/collab/ice.ts'

import { repls } from './repls.svelte.ts'
import { preview } from './preview.svelte.ts'
import { editor } from './editor.svelte.ts'

type Message = { t: 'u' | 'a'; d: ArrayBuffer | Uint8Array } | { t: 'kick' }

export type Participant = { id: number; name: string; color: string; file?: string; self: boolean }

const COLORS = [
  '#e11d48',
  '#2563eb',
  '#16a34a',
  '#d97706',
  '#9333ea',
  '#0891b2',
  '#db2777',
  '#4d7c0f',
]

// Host-as-hub: guests connect only to the host, which relays every update.
// That makes the host the one authority, so removing someone is enforceable.
class SessionState {
  role = $state<'host' | 'guest' | null>(null)
  connecting = $state(false)
  notice = $state('')
  participants = $state<Participant[]>([])
  hostId = $state('')
  token = $state('')
  // set once there is content to show: at once for the host, after the first sync for a guest
  doc = $state.raw<Y.Doc>()
  awareness = $state.raw<Awareness>()

  private peer?: Peer
  private ydoc?: Y.Doc
  private presence?: Awareness
  private conns = new Map<DataConnection, Set<number>>()
  private replId = ''
  private saveTimer?: ReturnType<typeof setTimeout>

  get link() {
    if (this.role !== 'host' || !this.hostId) return ''
    return `${location.origin}${location.pathname}?join=${this.hostId}&token=${this.token}`
  }

  async host(name: string) {
    if (this.role || !repls.getCurrentRepl()) return
    const options = await this.claim('host')
    // read the REPL only now, so edits made while waiting are part of the session
    const repl = repls.getCurrentRepl()
    if (!options || !repl) return this.leave()

    const doc = new Y.Doc()
    treeToDoc(repl.code, doc)
    meta(doc).set('name', repl.name)
    this.replId = repl.id
    this.token = nanoid()

    const peer = this.begin(doc, name, options)
    this.expose()
    peer.on('open', (id) => {
      this.hostId = id
      this.connecting = false
    })
    peer.on('connection', (conn) => {
      if (conn.metadata?.token !== this.token) {
        conn.on('open', () => conn.close())
        return
      }
      this.wire(peer, conn)
      conn.on('open', () => {
        conn.send({ t: 'u', d: Y.encodeStateAsUpdate(doc) })
        const ids = [...this.presence!.getStates().keys()]
        conn.send({ t: 'a', d: encodeAwarenessUpdate(this.presence!, ids) })
      })
    })
  }

  async join(hostId: string, token: string, name: string) {
    if (this.role) return
    const options = await this.claim('guest')
    if (!options) return

    const doc = new Y.Doc()
    const peer = this.begin(doc, name, options)
    this.hostId = hostId
    peer.on('open', () => {
      const conn = peer.connect(hostId, { metadata: { token }, reliable: true })
      this.wire(peer, conn)
      conn.on('open', () => {
        conn.send({ t: 'a', d: encodeAwarenessUpdate(this.presence!, [doc.clientID]) })
      })
    })
  }

  kick(id: number) {
    for (const [conn, ids] of this.conns) {
      if (!ids.has(id)) continue
      conn.send({ t: 'kick' })
      conn.close({ flush: true })
      this.drop(conn)
    }
    // the old link dies with the old token; everyone still connected is unaffected
    this.token = nanoid()
  }

  leave(notice = '') {
    if (!this.role) return
    this.role = null

    clearTimeout(this.saveTimer)
    this.save()

    this.peer?.destroy()
    this.presence?.destroy()
    this.ydoc?.destroy()
    this.peer = this.ydoc = this.presence = this.doc = this.awareness = undefined
    this.conns.clear()
    this.replId = ''
    repls.sharedDoc = null

    this.connecting = false
    this.participants = []
    this.hostId = this.token = ''
    this.notice = notice
  }

  // take the role first so the UI shows progress while the TURN credentials are fetched;
  // resolves to nothing if the session was left, or started again, in the meantime
  private async claim(role: 'host' | 'guest') {
    this.role = role
    this.connecting = true
    this.notice = ''
    const options = await peerOptions()
    return this.role === role && !this.peer ? options : undefined
  }

  private begin(doc: Y.Doc, name: string, options: PeerOptions) {
    const role = this.role
    const awareness = new Awareness(doc)
    const color = COLORS[doc.clientID % COLORS.length]

    doc.on('update', (update: Uint8Array, origin: unknown) => {
      this.broadcast({ t: 'u', d: update }, origin)
      clearTimeout(this.saveTimer)
      this.saveTimer = setTimeout(() => this.save(), 300)
    })
    // new and removed files should show up in the file tree without the typing delay
    files(doc).observe(() => this.save())

    awareness.on(
      'update',
      (
        { added, updated, removed }: Record<'added' | 'updated' | 'removed', number[]>,
        origin: unknown
      ) => {
        // remember which clients arrived over which connection, so they can be removed with it
        const seen = this.conns.get(origin as DataConnection)
        for (const id of added) seen?.add(id)

        const changed = [...added, ...updated, ...removed]
        this.broadcast({ t: 'a', d: encodeAwarenessUpdate(awareness, changed) }, origin)

        this.participants = [...awareness.getStates()].map(([id, state]) => ({
          id,
          name: String(state.user?.name ?? 'Someone'),
          color: String(state.user?.color ?? COLORS[0]),
          file: state.file,
          self: id === doc.clientID,
        }))
      }
    )

    // after the listener above, so the participant list includes yourself from the start
    awareness.setLocalStateField('user', { name, color, colorLight: `${color}33` })
    awareness.setLocalStateField('file', editor.currentFilePath.join('/'))

    const peer = new Peer(options)
    peer.on('error', (error) => {
      if (this.peer !== peer) return
      console.error('[webrepl:session] peer error', error)
      if (this.connecting) {
        this.leave(
          role === 'host'
            ? `Could not start a session (${error.type}).`
            : 'Could not join: the session has ended or the link is no longer valid.'
        )
      }
    })
    // only the broker socket dropped; open connections to peers keep working
    peer.on('disconnected', () => {
      if (this.peer === peer && !peer.destroyed) peer.reconnect()
    })

    this.peer = peer
    this.ydoc = doc
    this.presence = awareness
    return peer
  }

  private wire(peer: Peer, conn: DataConnection) {
    this.conns.set(conn, new Set())

    conn.on('data', (data) => {
      if (this.peer !== peer) return
      const msg = data as Message
      // a peer is a trust boundary: a malformed message must not take the session down
      try {
        if (msg.t === 'u') {
          Y.applyUpdate(this.ydoc!, new Uint8Array(msg.d), conn)
          if (this.role === 'guest' && !this.replId) this.firstSync(peer)
        } else if (msg.t === 'a') {
          applyAwarenessUpdate(this.presence!, new Uint8Array(msg.d), conn)
        } else if (msg.t === 'kick' && this.role === 'guest') {
          this.leave('You were removed from the session. Your copy is saved in your REPLs.')
        }
      } catch (error) {
        console.error('[webrepl:session] ignoring bad message', error)
      }
    })

    conn.on('close', () => {
      if (this.peer !== peer) return
      if (this.role === 'host') this.drop(conn)
      else if (this.doc) this.leave('The session ended. Your copy is saved in your REPLs.')
      else this.leave('Could not join: the session has ended or the link is no longer valid.')
    })
  }

  private drop(conn: DataConnection) {
    const ids = this.conns.get(conn)
    this.conns.delete(conn)
    if (ids && this.presence) removeAwarenessStates(this.presence, [...ids], 'left')
  }

  private broadcast(msg: Message, except: unknown) {
    for (const conn of this.conns.keys()) {
      if (conn !== except && conn.open) conn.send(msg)
    }
  }

  // a guest works on a local copy, so the preview, file tree and storage behave as usual
  private syncing = false
  private async firstSync(peer: Peer) {
    if (this.syncing) return
    this.syncing = true
    try {
      const doc = this.ydoc!
      // rejoining the same session reuses the copy instead of piling up duplicates
      const existing = repls.store.findOne({ joined: { $eq: this.hostId } })
      const id =
        existing?.id ??
        (await repls.create({
          name: meta(doc).get('name') ?? 'Shared',
          code: docToTree(doc),
          joined: this.hostId,
        }))
      await repls.setCurrentId(id)
      if (this.peer !== peer) return

      this.replId = id
      if (!files(doc).has(editor.currentFilePath.join('/'))) {
        const first = [...files(doc).keys()].find((key) => !key.endsWith('/'))
        if (first) editor.currentFilePath = first.split('/')
      }
      this.expose()
      this.connecting = false
      this.save()
    } finally {
      this.syncing = false
    }
  }

  private expose() {
    this.doc = this.ydoc
    this.awareness = this.presence
    repls.sharedDoc = this.ydoc ?? null
  }

  private save() {
    const doc = this.ydoc
    if (!doc || !this.replId) return
    repls.store.updateOne(
      { id: { $eq: this.replId } },
      {
        $set: {
          code: docToTree(doc),
          name: meta(doc).get('name') ?? 'Untitled',
          updated: new Date().toISOString(),
        },
      }
    )
    preview.refresh()
  }

  constructor() {
    // closing the tab should end the session for everyone promptly, not after a timeout
    if (typeof window !== 'undefined') window.addEventListener('pagehide', () => this.leave())
  }
}

const session = new SessionState()

export { session }
