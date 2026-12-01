/** "Chicken Karahi (home)" → "chicken-karahi-home". Matches the slug check in the database. */
export function slugify(text: string) {
  const slug = text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "")
  return slug || `item-${Date.now().toString(36)}`
}
