/**
 * SQLite JSON helpers
 * Prisma SQLite stores JSON as String — these helpers handle the conversion.
 */

export function toJsonString(value: any): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

export function fromJsonString<T = any>(value: string | null | undefined): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return value as any;
  }
}

/** Parse wiki page JSON fields from DB strings */
export function parseWikiPage(page: any) {
  if (!page) return page;
  return {
    ...page,
    content: fromJsonString(page.content),
    excalidrawData: fromJsonString(page.excalidrawData),
    children: page.children?.map(parseWikiPage) || [],
  };
}

/** Parse AI project JSON fields */
export function parseProject(project: any) {
  if (!project) return project;
  return {
    ...project,
    columns: fromJsonString(project.columns) || ['BACKLOG', 'TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'],
    cards: project.cards?.map(parseCard) || [],
  };
}

export function parseCard(card: any) {
  if (!card) return card;
  return {
    ...card,
    content: fromJsonString(card.content),
  };
}

/** Parse team member customIds */
export function parseTeamMember(member: any) {
  if (!member) return member;
  return {
    ...member,
    customIds: fromJsonString(member.customIds) || {},
  };
}
