export function generateSku(
  brand: string,
  model: string,
  attributes: Record<string, string>
): string {
  const attr = Object.values(attributes)
    .map((v) => v.trim().replace(/\s+/g, ""))
    .join("-")
  return [brand, model, attr].filter(Boolean).join("-").toUpperCase()
}