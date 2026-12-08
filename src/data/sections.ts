import sections from './sections.json';

export interface Section {
  slug: string;
  name: string;
}

export const SECTIONS: Section[] = sections;

export function sectionName(slug: string): string {
  return SECTIONS.find((s) => s.slug === slug)?.name ?? slug;
}
