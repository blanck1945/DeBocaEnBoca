import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { getDashboardMencionesByName } from "@/lib/dashboard-menciones";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const name = session.user.name ?? "";
  const { mentionedPosts, mentionedComments } = await getDashboardMencionesByName(name);

  return NextResponse.json({
    mentionedPosts,
    mentionedComments,
    total: mentionedPosts.length + mentionedComments.length,
  });
}
