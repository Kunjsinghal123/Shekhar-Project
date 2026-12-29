export type VariantCombination = { attributes: Record<string, string> }

export function generateVariants(attributes: Record<string, string[]>): VariantCombination[] {
  const keys = Object.keys(attributes)
  if (!keys.length) return []
  return keys.reduce<VariantCombination[]>(
    (combinations, key) => {
      const values = attributes[key]
      return combinations.flatMap((combo) =>
        values.map((value) => ({ attributes: { ...combo.attributes, [key]: value } }))
      )
    },
    [{ attributes: {} }]
  )
}