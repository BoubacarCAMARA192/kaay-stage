export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function uniqueSlug(title: string): string {
  const base = slugify(title) || "stage";
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${base}-${suffix}`;
}
