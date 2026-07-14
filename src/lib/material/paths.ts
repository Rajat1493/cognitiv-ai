/** Base path for Material Master routes inside BhriguOne Platform. */
export const MATERIAL_MASTER_BASE = '/material-master';

export function mmPath(subpath: string): string {
  const normalized = subpath.startsWith('/') ? subpath : `/${subpath}`;
  return `${MATERIAL_MASTER_BASE}${normalized}`;
}
