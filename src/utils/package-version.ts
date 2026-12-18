import { readFileSync } from 'node:fs'

const PACKAGE_MANIFEST_URL = new URL('../../package.json', import.meta.url)

/**
 * Reads the version of this package from its `package.json`, which sits at the same relative
 * path from `src` and from `dist`.
 *
 * @throws When the manifest cannot be read or holds no version
 */
export function readPackageVersion(): string {
  const manifest: unknown = JSON.parse(readFileSync(PACKAGE_MANIFEST_URL, 'utf8'))
  const version =
    typeof manifest === 'object' && manifest !== null && 'version' in manifest
      ? manifest.version
      : undefined
  if (typeof version !== 'string' || version === '') {
    throw new Error('The package manifest holds no version')
  }
  return version
}
