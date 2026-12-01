/**
 * Colour names come from Shopify. This map only turns a name into a swatch
 * colour for the filter panel — it never invents a product colour.
 */
const NAMED: Record<string, string> = {
  "cobalt blue": "#2f5fd0",
  "royal blue": "#4169e1",
  "navy blue": "#1f2a44",
  "sky blue": "#8ec7e8",
  "sunshine yellow": "#f4c430",
  "mustard yellow": "#d9a520",
  "emerald green": "#1f8a5b",
  "sage green": "#9bb08a",
  "forest green": "#2f5d3a",
  "tangerine orange": "#f07820",
  "coral pink": "#f4796b",
  "fuchsia pink": "#d63384",
  "baby pink": "#f7c8d4",
  "rose pink": "#e79ab0",
  "lavender purple": "#9b7ede",
  "grape purple": "#6b3fa0",
  "ivory white": "#f6f1e6",
  "off white": "#f3efe6",
  "pure white": "#ffffff",
  "cherry red": "#c0272d",
  "maroon red": "#7d2230",
  "burnt brown": "#8b5a2b",
  "chocolate brown": "#5b3a29",
  "charcoal grey": "#3f4550",
  "heather grey": "#9aa1ab",
  "black": "#1c1c1c",
  "mint green": "#a8e0c4",
  "teal blue": "#1f8a8a",
  "peach": "#f7b799",
  "gold": "#c9a227",
  "silver": "#c7ccd1",
};

const FALLBACK = "#c9d6bc";

export function colourHex(name: string): string {
  if (!name) return FALLBACK;
  const key = name.trim().toLowerCase();
  if (NAMED[key]) return NAMED[key];
  const words = key.split(/[\s-]+/);
  for (const word of words) {
    if (NAMED[word]) return NAMED[word];
  }
  return FALLBACK;
}
