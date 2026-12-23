import type { Asset } from '@/types/asset'

export const FOLDER_SEPARATOR = '/'

export type AssetEntry = { kind: 'folder'; name: string; path: string } | { kind: 'file'; name: string; asset: Asset }

export function joinFolderPath(folderPath: string, name: string): string {
  return folderPath === '' ? name : `${folderPath}${FOLDER_SEPARATOR}${name}`
}

export function splitFolderPath(folderPath: string): Array<string> {
  return folderPath === '' ? [] : folderPath.split(FOLDER_SEPARATOR)
}

export function listFolderEntries(assets: Array<Asset>, folderPath: string): Array<AssetEntry> {
  const prefix = folderPath === '' ? '' : `${folderPath}${FOLDER_SEPARATOR}`
  const folders = new Map<string, AssetEntry>()
  const files: Array<AssetEntry> = []

  for (const asset of assets) {
    if (!asset.fileName.startsWith(prefix)) continue

    const relativeName = asset.fileName.slice(prefix.length)
    const separatorIndex = relativeName.indexOf(FOLDER_SEPARATOR)

    if (separatorIndex === -1) {
      files.push({ kind: 'file', name: relativeName, asset })
      continue
    }

    const folderName = relativeName.slice(0, separatorIndex)
    folders.set(folderName, { kind: 'folder', name: folderName, path: joinFolderPath(folderPath, folderName) })
  }

  const byName = (a: AssetEntry, b: AssetEntry) => a.name.localeCompare(b.name)
  return [...[...folders.values()].sort(byName), ...files.sort(byName)]
}

export function getParentFolderPath(fileName: string): string {
  const separatorIndex = fileName.lastIndexOf(FOLDER_SEPARATOR)
  return separatorIndex === -1 ? '' : fileName.slice(0, separatorIndex)
}

export function hasAllowedExtension(fileName: string, extensions: Array<string>): boolean {
  if (extensions.length === 0) return true

  const extensionIndex = fileName.lastIndexOf('.')
  if (extensionIndex === -1) return false

  const fileExtension = fileName.slice(extensionIndex + 1).toLowerCase()
  return extensions.some((extension) => extension.toLowerCase() === fileExtension)
}

export function filterAssetsByExtensions(assets: Array<Asset>, extensions: Array<string>): Array<Asset> {
  return assets.filter((asset) => hasAllowedExtension(asset.fileName, extensions))
}
