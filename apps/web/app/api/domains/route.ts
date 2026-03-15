import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db, domains, eq, and, desc, count } from "@deliverkit/db";
import { getUserTier, getDomainLimit } from "@/lib/tier";
import { z } from "zod";

const addDomainSchema = z.object({
  domain: z
    .string()
    .min(1)
    .max(255)
    .regex(
      /^[a-zA-Z0-9][a-zA-Z0-9-_.]*\.[a-zA-Z]{2,}$/,
      "Invalid domain format"
    ),
  alertPreference: z
    .enum(["all", "critical_only", "none"])
    .optional()
    .default("all"),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userDomains = await db
    .select()
    .from(domains)
    .where(eq(domains.userId, session.user.id))
    .orderBy(desc(domains.createdAt));

  return NextResponse.json({ domains: userDomains });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as unknown;
    const parsed = addDomainSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const tier = await getUserTier(session.user.id);
    const limit = getDomainLimit(tier);

    if (limit !== Infinity) {
      const [result] = await db
        .select({ value: count() })
        .from(domains)
        .where(eq(domains.userId, session.user.id));

      if (result && result.value >= limit) {
        return NextResponse.json(
          {
            error: `Plan limit reached. ${tier} plan allows ${limit} domain(s). Upgrade to add more.`,
          },
          { status: 403 }
        );
      }
    }

    const [existing] = await db
      .select({ id: domains.id })
      .from(domains)
      .where(
        and(
          eq(domains.userId, session.user.id),
          eq(domains.domain, parsed.data.domain.toLowerCase())
        )
      )
      .limit(1);

    if (existing) {
      return NextResponse.json(
        { error: "Domain already monitored" },
        { status: 409 }
      );
    }

    const [newDomain] = await db
      .insert(domains)
      .values({
        userId: session.user.id,
        domain: parsed.data.domain.toLowerCase(),
        alertPreference: parsed.data.alertPreference,
      })
      .returning();

    return NextResponse.json({ domain: newDomain }, { status: 201 });
  } catch (err) {
    console.error("Add domain error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
