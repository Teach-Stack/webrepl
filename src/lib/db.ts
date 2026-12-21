import { Collection, type CollectionOptions } from '@signaldb/core'
import prepareIndexedDB from '@signaldb/indexeddb'

// same database, store and version that @signaldb/indexeddb v1 created, so saved REPLs carry over
const storage = prepareIndexedDB({
  databaseName: 'signaldb-repls',
  version: 1,
  schema: { items: [] },
})

type File = {
  name: string
  content: string
}

export interface Directory {
  name: string
  children: Array<File | Directory>
}

export interface REPL {
  id: string
  name: string
  code: Directory
  created: string
  updated: string
  // id of the multiplayer session this copy was joined from
  joined?: string
}

export class REPLCollection extends Collection<REPL> {
  constructor(opts: CollectionOptions<REPL, any> = {}) {
    super({
      ...opts,
      name: 'repls',
      persistence: storage('items'),
      enableDebugMode: true,
    })
  }
}
