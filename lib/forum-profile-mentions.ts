import { forumPosts } from "@/db/schema";
import { and, eq, like, or, type SQL } from "drizzle-orm";

/** Posts del foro que cuentan como “mención” del perfil: FK o texto que cita el nombre público. */
export function forumMentionsBaseWhere(profileId: number, userName: string | null | undefined): SQL {
  if (userName?.trim()) {
    const term = `%${userName.trim()}%`;
    return or(
      eq(forumPosts.mentionedProfileId, profileId),
      like(forumPosts.title, term),
      like(forumPosts.body, term),
    )!;
  }
  return eq(forumPosts.mentionedProfileId, profileId);
}

/** Filtro extra por palabra en título o cuerpo (listado /menciones). */
export function forumMentionsSearchFilter(qTrim: string): SQL {
  const term = `%${qTrim}%`;
  return or(like(forumPosts.title, term), like(forumPosts.body, term))!;
}
