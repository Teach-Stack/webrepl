import type { PeerOptions } from 'peerjs'

// Asked for when a session starts, not at load, so people who never collaborate don't pay for it.
// Falls back to PeerJS defaults when /api/turn fails (e.g. TURN secrets not set)
export const peerOptions = (): Promise<PeerOptions> =>
  fetch('/api/turn')
    .then((res) => (res.ok ? res.json() : undefined))
    .then((data) => (data?.iceServers ? { config: { iceServers: data.iceServers } } : {}))
    .catch(() => ({}))
