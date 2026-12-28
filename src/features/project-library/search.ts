import type { ProjectLibraryItem } from "@/application/queries/project-library-query";

export type LibraryFilter = "all" | "draft" | "backup";

// Fold diacritics, Arabic elongation and hamza forms only in the search index.
function normalize(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\p{M}ـ]/gu, "")
    .replace(/\s+/gu, " ")
    .trim()
    .toLowerCase();
}

export function filterProjects(items: ProjectLibraryItem[], query: string, filter: LibraryFilter) {
  const term = normalize(query);
  return items.filter(({ metadata, setupDraft, backupRecommended }) => {
    if (filter === "draft" && !setupDraft) return false;
    if (filter === "backup" && !backupRecommended) return false;
    return (
      !term ||
      [metadata.name, metadata.clientName].some((value) => value && normalize(value).includes(term))
    );
  });
}
