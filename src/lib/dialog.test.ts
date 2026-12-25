import assert from 'node:assert/strict'
import { test } from 'node:test'

import { closeOnOutsideClick } from './dialog.ts'

test('closes only when the press and the release are both outside', () => {
  let closed = 0
  const dialog = Object.assign(new EventTarget(), {
    getBoundingClientRect: () => ({ left: 10, right: 20, top: 10, bottom: 20 }),
    close: () => closed++,
  })
  closeOnOutsideClick(dialog as unknown as HTMLDialogElement)

  const fire = (type: string, at: number) =>
    dialog.dispatchEvent(Object.assign(new Event(type), { clientX: at, clientY: at }))
  const press = (down: number, up: number) => {
    fire('mousedown', down)
    fire('click', up)
  }

  press(15, 15)
  press(15, 5) // text selection dragged out of the dialog
  press(5, 15)
  assert.equal(closed, 0)

  press(5, 5)
  assert.equal(closed, 1)
})
