import { NextRequest, NextResponse } from "next/server";
import { db, domains, eq, and } from "@deliverkit/db";
import { auth } from "@/auth";

export async function GET(req: NextRequest) {
  const domainName = req.nextUrl.searchParams.get("domain");
  if (!domainName) {
    return NextResponse.json({ error: "domain param required" }, { status: 400 });
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.redirect(
      new URL(
        `/login?redirect=/api/alerts/unsubscribe?domain=${encodeURIComponent(domainName)}`,
        req.url
      )
    );
  }

  const [domain] = await db
    .select({ id: domains.id })
    .from(domains)
    .where(
      and(
        eq(domains.domain, domainName),
        eq(domains.userId, session.user.id)
      )
    )
    .limit(1);

  if (!domain) {
    return NextResponse.json({ error: "Domain not found" }, { status: 404 });
  }

  await db
    .update(domains)
    .set({ alertPreference: "none" })
    .where(eq(domains.id, domain.id));

  return NextResponse.redirect(new URL("/dashboard?unsubscribed=1", req.url));
}
