/** One value from a page's address: the first if the name came twice; undefined when it is missing or empty. */
export function oneParam(value: string | string[] | undefined) {
  const first = Array.isArray(value) ? value[0] : value;
  return first?.trim() || undefined;
}
