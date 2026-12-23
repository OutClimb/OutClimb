const DEV_MODE = 'dev'
const DEV_ASSET_ORIGIN = 'http://assets.outclimb.local'
const PRODUCTION_ASSET_ORIGIN = 'https://assets.outclimb.gay'

export function getAssetUrl(fileName: string): string {
  const origin = import.meta.env.MODE === DEV_MODE ? DEV_ASSET_ORIGIN : PRODUCTION_ASSET_ORIGIN
  return `${origin}/${fileName}`
}
