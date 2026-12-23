'use client'

import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { createAsset, updateAsset } from '@/api/asset'
import { DialogFooter } from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { hasAllowedExtension, joinFolderPath } from '@/lib/asset-folder'
import { readFileToBase64 } from '@/lib/file'
import { UnauthorizedError } from '@/errors/unauthorized'
import useAssetStore from '@/stores/asset'
import { useCallback, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import useSelfStore from '@/stores/self'
import type { Asset } from '@/types/asset'

const MAX_ENCODED_FILE_LENGTH = 10485480

interface FormData {
  id: number
  fileName: string
  contentType: string
  data: string
}

const emptyFormData: FormData = {
  id: 0,
  fileName: '',
  contentType: '',
  data: '',
}

interface AssetFormProps {
  initialAsset?: Asset
  onSaved: (asset: Asset) => void
  onCancel: () => void
  extensions?: Array<string>
  folderPath?: string
}

export function AssetForm({ initialAsset, onSaved, onCancel, extensions = [], folderPath = '' }: AssetFormProps) {
  const navigate = useNavigate()
  const { token } = useSelfStore()
  const { populateSingle } = useAssetStore()

  const isEditing = initialAsset !== undefined

  const fileInput = useRef<HTMLInputElement>(null)
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [formError, setFormError] = useState({ file: '', fileName: '' })
  const [formData, setFormData] = useState<FormData>(
    initialAsset ? { ...emptyFormData, id: initialAsset.id, fileName: initialAsset.fileName } : emptyFormData,
  )

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!e.target.files || e.target.files.length === 0) return
      const file = e.target.files[0]
      const data = await readFileToBase64(file)
      setFormData((prev) => ({
        ...prev,
        fileName: isEditing ? prev.fileName : joinFolderPath(folderPath, file.name),
        contentType: file.type,
        data,
      }))
    },
    [isEditing, folderPath],
  )

  const handleFileNameChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, fileName: e.target.value }))
  }, [])

  const handleClear = useCallback(() => {
    if (fileInput.current) fileInput.current.value = ''
    setFormData((prev) => ({ ...prev, contentType: '', data: '' }))
  }, [])

  const handleSubmit = useCallback(
    async (e: React.SyntheticEvent) => {
      e.preventDefault()
      e.stopPropagation()
      let hasError = false
      const nextError = { file: '', fileName: '' }

      if (!formData.fileName.trim()) {
        hasError = true
        nextError.fileName = 'Please fill in this field'
      } else if (!hasAllowedExtension(formData.fileName.trim(), extensions)) {
        hasError = true
        nextError.fileName = `File name must end in ${extensions.map((extension) => `.${extension}`).join(', ')}`
      }

      if (!isEditing && !formData.data) {
        hasError = true
        nextError.file = 'Please select a file to upload'
      } else if (formData.data.length > MAX_ENCODED_FILE_LENGTH) {
        hasError = true
        nextError.file = 'File is too large. File must be under 10MB.'
      }

      setFormError(nextError)

      if (!hasError) {
        setIsLoading(true)
        try {
          const payload = {
            id: formData.id,
            fileName: formData.fileName.trim(),
            contentType: formData.contentType.trim(),
            data: formData.data.trim(),
          }
          const asset = isEditing ? await updateAsset(token || '', payload) : await createAsset(token || '', payload)
          populateSingle(asset)
          onSaved(asset)
        } catch (error) {
          if (error instanceof UnauthorizedError) {
            navigate({ to: '/manage/login' })
          }
        }
        setIsLoading(false)
      }
    },
    [formData, isEditing, extensions, populateSingle, onSaved, token, navigate],
  )

  return (
    <>
      <div className="no-scrollbar -mx-6 -my-1 max-h-[70vh] overflow-y-auto px-6 py-1">
        <form onSubmit={handleSubmit}>
          <FieldGroup>
            {(isEditing || formData.data) && (
              <Field>
                <FieldLabel htmlFor="fileName">File name</FieldLabel>
                <Input
                  id="fileName"
                  name="fileName"
                  type="text"
                  value={formData.fileName}
                  onChange={handleFileNameChange}
                  disabled={isLoading}
                  required
                />
                <FieldDescription>
                  Use forward slashes to place the file in a folder, e.g. photos/2026/gym.jpg
                </FieldDescription>
                <FieldError>{formError.fileName}</FieldError>
              </Field>
            )}

            <Field>
              <FieldLabel htmlFor="file">File</FieldLabel>
              <Input
                id="file"
                name="file"
                type="file"
                accept={extensions.map((extension) => `.${extension}`).join(',') || undefined}
                onChange={handleFileChange}
                disabled={isLoading}
                ref={fileInput}
                required={!isEditing}
              />
              {formData.data && (
                <Button variant="ghost" size="sm" type="button" className="self-start" onClick={handleClear}>
                  <X /> Clear file
                </Button>
              )}
              <FieldError>{formError.file}</FieldError>
            </Field>
          </FieldGroup>
        </form>
      </div>

      <DialogFooter>
        <Button disabled={isLoading} variant="secondary" type="button" onClick={onCancel}>
          Cancel
        </Button>
        <Button disabled={isLoading} variant="default" type="button" onClick={handleSubmit}>
          {isEditing ? 'Save' : 'Upload'}
        </Button>
      </DialogFooter>
    </>
  )
}
