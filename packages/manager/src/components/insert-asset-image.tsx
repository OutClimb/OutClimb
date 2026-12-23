import { ButtonWithTooltip, insertImage$, usePublisher } from '@mdxeditor/editor'
import { ImagePlus } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { fetchAssets } from '@/api/asset'
import { AssetPickerDialog } from '@/components/asset/asset-picker'
import { UnauthorizedError } from '@/errors/unauthorized'
import { getAssetUrl } from '@/lib/asset-url'
import useAssetStore from '@/stores/asset'
import useSelfStore from '@/stores/self'

const IMAGE_FILE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'svg', 'webp', 'gif']

export function InsertAssetImage() {
  const navigate = useNavigate()
  const { token } = useSelfStore()
  const { data: assetsById, populate: populateAssets, isEmpty: hasNoAssets } = useAssetStore()
  const insertImage = usePublisher(insertImage$)
  const [isPickerOpen, setIsPickerOpen] = useState(false)

  const assets = useMemo(() => Object.values(assetsById), [assetsById])

  const handleOpenPicker = useCallback(async () => {
    setIsPickerOpen(true)
    if (!hasNoAssets()) return

    try {
      populateAssets(await fetchAssets(token ?? ''))
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        navigate({ to: '/manage/login' })
      }
    }
  }, [hasNoAssets, populateAssets, token, navigate])

  const handleSelect = useCallback(
    (assetId: number | null) => {
      const asset = assets.find((candidate) => candidate.id === assetId)
      if (asset) insertImage({ src: getAssetUrl(asset.fileName), altText: '' })
    },
    [assets, insertImage],
  )

  return (
    <>
      <ButtonWithTooltip title="Insert image" onClick={handleOpenPicker}>
        <ImagePlus className="size-5" />
      </ButtonWithTooltip>
      <AssetPickerDialog
        open={isPickerOpen}
        onOpenChange={setIsPickerOpen}
        assets={assets}
        onSelect={handleSelect}
        extensions={IMAGE_FILE_EXTENSIONS}
        title="Insert an image"
      />
    </>
  )
}
