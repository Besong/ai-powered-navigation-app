export function getRouteParam(
  value: string | string[] | undefined
): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error("Invalid route parameter");
  }

  return value;
}