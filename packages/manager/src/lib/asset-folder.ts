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
