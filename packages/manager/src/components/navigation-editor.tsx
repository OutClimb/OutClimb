import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FieldError } from '@/components/ui/field'
import { FormActions } from '@/components/form-actions'
import { LinkInput } from '@/components/event/link-input'
import { Spinner } from '@/components/ui/spinner'
import { hasEventLinkErrors, normalizeEventLink, validateEventLink, type EventLinkErrors } from '@/lib/event-link'
import { useState } from 'react'
import type { Navigation } from '@/types/navigation'

const MENUS = [
  { id: 'header', title: 'Top Navigation' },
  { id: 'explore', title: 'Footer Explore Column' },
  { id: 'contact', title: 'Footer Contact Column' },
  { id: 'social', title: 'Footer Follow Column' },
  { id: 'footer', title: 'Footer Bottom Row' },
] as const

type NavigationErrors = Record<keyof Navigation, Array<EventLinkErrors>>

const NO_ERRORS: NavigationErrors = { header: [], explore: [], contact: [], social: [], footer: [] }

interface NavigationEditorProps {
  initialNavigation: Navigation
  canEdit: boolean
  onSave: (navigation: Navigation) => Promise<void>
}

export function NavigationEditor({ initialNavigation, canEdit, onSave }: NavigationEditorProps) {
  const [navigation, setNavigation] = useState<Navigation>(initialNavigation)
  const [errors, setErrors] = useState<NavigationErrors>(NO_ERRORS)
  const [saveMessage, setSaveMessage] = useState<string>('')
  const [saveError, setSaveError] = useState<string>('')
  const [isSaving, setIsSaving] = useState<boolean>(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaveMessage('')
    setSaveError('')

    const linkErrors: NavigationErrors = {
      header: navigation.header.map(validateEventLink),
      explore: navigation.explore.map(validateEventLink),
      contact: navigation.contact.map(validateEventLink),
      social: navigation.social.map(validateEventLink),
      footer: navigation.footer.map(validateEventLink),
    }
    setErrors(linkErrors)
    if (Object.values(linkErrors).some(hasEventLinkErrors)) return

    setIsSaving(true)
    try {
      await onSave({
        header: navigation.header.map(normalizeEventLink),
        explore: navigation.explore.map(normalizeEventLink),
        contact: navigation.contact.map(normalizeEventLink),
        social: navigation.social.map(normalizeEventLink),
        footer: navigation.footer.map(normalizeEventLink),
      })
      setSaveMessage('Navigation saved')
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'An error occurred. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      {MENUS.map((menu) => (
        <Card key={menu.id}>
          <CardHeader>
            <CardTitle>{menu.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <LinkInput
              id={`${menu.id}-links`}
              links={navigation[menu.id]}
              errors={errors[menu.id]}
              onChange={(links) => {
                setNavigation({ ...navigation, [menu.id]: links })
                setErrors({ ...errors, [menu.id]: [] })
                setSaveMessage('')
              }}
              disabled={!canEdit || isSaving}
            />
          </CardContent>
        </Card>
      ))}

      {canEdit && (
        <FormActions>
          <p role="status" className="text-sm text-muted-foreground">
            {saveMessage}
          </p>
          <FieldError>{saveError}</FieldError>
          <Button type="submit" disabled={isSaving}>
            {isSaving && <Spinner />}
            Save
          </Button>
        </FormActions>
      )}
    </form>
  )
}
