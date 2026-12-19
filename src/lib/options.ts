/** What a product's options can be: the stored name (shown translated in the store) and an example for the admin form. */
export const OPTION_NAMES = [
  ["Pack", "6-pack"],
  ["Size", "Large"],
  ["Colour", "Red"],
  ["Flavour", "Strawberry"],
  ["Weight", "500 g"],
  ["Model", "Pro"],
  ["Option", "Second option"],
] as const;

type Opt = { group: string; name: string };
/** Options the shopper can really choose (a "Single can" row is the product itself; old "Size" rows are ignored). */
export const realOptions = <T extends Opt>(variants: T[]) =>
  variants.filter((v) => v.group === "Pack" && v.name.trim().toLowerCase() !== "single can");

/** "T-shirt · Black" for the product itself when it is one of several options, so orders say which one was bought. */
export function baseOptionName(p: { name: string; optionBase: string; variants: Opt[] }) {
  return p.optionBase && realOptions(p.variants).length ? `${p.name} · ${p.optionBase}` : p.name;
}
