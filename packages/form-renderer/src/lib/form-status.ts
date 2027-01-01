import type { Form } from '../types/form'

function formatDate(ms: number): string {
  // The backend always operates in Central Time, so show times in it regardless of the visitor's timezone.
  return new Date(ms).toLocaleString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'America/Chicago',
    timeZoneName: 'short',
  })
}

// Explains why a form can't be filled out, or returns null when it is open.
export function getStatusMessage(form: Form): string | null {
  switch (form.status) {
    case 'notOpen':
      return (
        form.notOpenMessage ||
        (form.opensOn ? `Registration opens on ${formatDate(form.opensOn)}.` : 'Registration is not open yet.')
      )
    case 'closed':
      return form.closedMessage || 'Registration for this event has closed.'
    case 'filled':
      return form.filledMessage || 'This event is full. Thank you for your interest!'
    default:
      return null
  }
}
