import { describe, expect, it } from 'vitest'
import {
  filterAssetsByExtensions,
  getParentFolderPath,
  hasAllowedExtension,
  joinFolderPath,
  listFolderEntries,
  splitFolderPath,
} from './asset-folder'

const assets = [
  { id: 1, fileName: 'logo.png' },
  { id: 2, fileName: 'photos/climb.jpg' },
  { id: 3, fileName: 'photos/2026/gym.jpg' },
  { id: 4, fileName: 'photos/2026/wall.jpg' },
  { id: 5, fileName: 'docs/waiver.pdf' },
]

describe('listFolderEntries', () => {
  it('lists root folders before root files', () => {
    expect(listFolderEntries(assets, '')).toEqual([
      { kind: 'folder', name: 'docs', path: 'docs' },
      { kind: 'folder', name: 'photos', path: 'photos' },
      { kind: 'file', name: 'logo.png', asset: assets[0] },
    ])
  })

  it('lists nested folders and files once each', () => {
    expect(listFolderEntries(assets, 'photos')).toEqual([
      { kind: 'folder', name: '2026', path: 'photos/2026' },
      { kind: 'file', name: 'climb.jpg', asset: assets[1] },
    ])
  })

  it('does not match folders that only share a name prefix', () => {
    expect(listFolderEntries([{ id: 1, fileName: 'photos-old/a.jpg' }], 'photos')).toEqual([])
  })
})

describe('folder paths', () => {
  it('joins and splits paths', () => {
    expect(joinFolderPath('', 'photos')).toBe('photos')
    expect(joinFolderPath('photos', '2026')).toBe('photos/2026')
    expect(splitFolderPath('photos/2026')).toEqual(['photos', '2026'])
    expect(splitFolderPath('')).toEqual([])
  })
})

describe('filterAssetsByExtensions', () => {
  it('returns every asset when no extensions are given', () => {
    expect(filterAssetsByExtensions(assets, [])).toEqual(assets)
  })

  it('keeps only assets with a matching extension, ignoring case', () => {
    const mixedCase = [...assets, { id: 6, fileName: 'photos/LOUD.JPG' }]
    expect(filterAssetsByExtensions(mixedCase, ['jpg'])).toEqual([assets[1], assets[2], assets[3], mixedCase[5]])
  })

  it('drops assets without an extension', () => {
    expect(filterAssetsByExtensions([{ id: 1, fileName: 'README' }], ['png'])).toEqual([])
  })
})

describe('getParentFolderPath', () => {
  it('returns an empty path for root files', () => {
    expect(getParentFolderPath('logo.png')).toBe('')
  })

  it('returns the containing folder for nested files', () => {
    expect(getParentFolderPath('photos/2026/gym.jpg')).toBe('photos/2026')
  })
})

describe('hasAllowedExtension', () => {
  it('allows any file when no extensions are given', () => {
    expect(hasAllowedExtension('README', [])).toBe(true)
  })

  it('matches extensions ignoring case', () => {
    expect(hasAllowedExtension('photos/LOUD.JPG', ['jpg'])).toBe(true)
    expect(hasAllowedExtension('photos/loud.gif', ['jpg'])).toBe(false)
  })
})
