/** A changed file gets a new URL; unchanged media can still use the browser cache. */
export function mediaUrl(url: string): string {
  const version = __MEDIA_VERSIONS__[url];
  return version ? `${url}?v=${version}` : url;
}
