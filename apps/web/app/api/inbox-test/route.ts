import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db, domains, seedTests, eq, and, desc } from "@deliverkit/db";
import { getUserTier } from "@/lib/tier";
import { z } from "zod";
import { randomUUID } from "crypto";

const testSchema = z.object({
  domainId: z.string().uuid(),
});

type Provider = "gmail" | "outlook" | "yahoo" | "icloud";

interface ProviderResult {
  provider: Provider;
  inboxRate: number;
  spamRate: number;
  missingRate: number;
}

// Simulated inbox placement test — mock/stub data
// Real implementation requires actual seed email accounts per provider
function simulateInboxPlacement(domain: string): ProviderResult[] {
  const seed = domain
    .split("")
    .reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const rand = (base: number, variance: number): number => {
    const r = Math.abs(Math.sin(seed + base) * 100);
    return Math.min(100, Math.max(0, Math.round((r % variance) + (100 - variance))));
  };

  const providers: Provider[] = ["gmail", "outlook", "yahoo", "icloud"];
  return providers.map((provider, i) => {
    const inbox = rand(i * 13, 20);
    const spam = rand(i * 17, 15);
    const missing = Math.max(0, 100 - inbox - spam);
    return { provider, inboxRate: inbox, spamRate: spam, missingRate: missing };
  });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const tier = await getUserTier(session.user.id);
  if (tier === "free") {
    return NextResponse.json(
      {
        error:
          "Inbox placement testing is a Pro feature. Upgrade to access.",
      },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as unknown;
    const parsed = testSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const [domain] = await db
      .select()
      .from(domains)
      .where(
        and(
          eq(domains.id, parsed.data.domainId),
          eq(domains.userId, session.user.id)
        )
      )
      .limit(1);

    if (!domain) {
      return NextResponse.json({ error: "Domain not found" }, { status: 404 });
    }

    const messageId = `dk_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
    const results = simulateInboxPlacement(domain.domain);

    const inserted = await db
      .insert(seedTests)
      .values(
        results.map((r) => ({
          domainId: domain.id,
          provider: r.provider,
          inboxRate: String(r.inboxRate),
          spamRate: String(r.spamRate),
          missingRate: String(r.missingRate),
          messageId,
        }))
      )
      .returning();

    return NextResponse.json({ messageId, results: inserted }, { status: 201 });
  } catch (err) {
    console.error("Inbox test error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const domainId = req.nextUrl.searchParams.get("domainId");
  if (!domainId) {
    return NextResponse.json({ error: "domainId required" }, { status: 400 });
  }

  const [domain] = await db
    .select({ id: domains.id })
    .from(domains)
    .where(
      and(eq(domains.id, domainId), eq(domains.userId, session.user.id))
    )
    .limit(1);

  if (!domain) {
    return NextResponse.json({ error: "Domain not found" }, { status: 404 });
  }

  const tests = await db
    .select()
    .from(seedTests)
    .where(eq(seedTests.domainId, domainId))
    .orderBy(desc(seedTests.testedAt))
    .limit(20);

  return NextResponse.json({ tests });
}
