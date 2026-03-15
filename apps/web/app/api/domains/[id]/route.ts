import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db, domains, domainChecks, blacklistHits, eq, and, desc } from "@deliverkit/db";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [domain] = await db
    .select()
    .from(domains)
    .where(and(eq(domains.id, params.id), eq(domains.userId, session.user.id)))
    .limit(1);

  if (!domain) {
    return NextResponse.json({ error: "Domain not found" }, { status: 404 });
  }

  const checks = await db
    .select()
    .from(domainChecks)
    .where(eq(domainChecks.domainId, params.id))
    .orderBy(desc(domainChecks.checkedAt))
    .limit(50);

  const hits = await db
    .select()
    .from(blacklistHits)
    .where(eq(blacklistHits.domainId, params.id))
    .orderBy(desc(blacklistHits.listedAt))
    .limit(20);

  return NextResponse.json({ domain, checks, blacklistHits: hits });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [domain] = await db
    .select({ id: domains.id })
    .from(domains)
    .where(and(eq(domains.id, params.id), eq(domains.userId, session.user.id)))
    .limit(1);

  if (!domain) {
    return NextResponse.json({ error: "Domain not found" }, { status: 404 });
  }

  await db.delete(domains).where(eq(domains.id, params.id));

  return NextResponse.json({ success: true });
}
