import type { Attachment } from 'svelte/attachments'

// Stands in for closedby="any", which Safari lacks
export const closeOnOutsideClick: Attachment<HTMLDialogElement> = (dialog) => {
  const isOutside = (e: MouseEvent) => {
    // padding clicks also target the dialog, so compare against its box
    const { left, right, top, bottom } = dialog.getBoundingClientRect()
    const inside =
      e.clientX >= left && e.clientX <= right && e.clientY >= top && e.clientY <= bottom
    return e.target === dialog && !inside
  }

  // selecting text in an input and releasing outside also clicks the dialog, so check the press too
  let pressedOutside = false
  const onmousedown = (e: MouseEvent) => {
    pressedOutside = isOutside(e)
  }
  const onclick = (e: MouseEvent) => {
    if (pressedOutside && isOutside(e)) dialog.close()
  }

  dialog.addEventListener('mousedown', onmousedown)
  dialog.addEventListener('click', onclick)
  return () => {
    dialog.removeEventListener('mousedown', onmousedown)
    dialog.removeEventListener('click', onclick)
  }
}
