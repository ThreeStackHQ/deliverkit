import { db, subscriptions, eq } from "@deliverkit/db";

export type Tier = "free" | "pro" | "agency";

export async function getUserTier(userId: string): Promise<Tier> {
  const [sub] = await db
    .select({ tier: subscriptions.tier, status: subscriptions.status })
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .limit(1);

  if (!sub || sub.status !== "active") return "free";
  return sub.tier;
}

export function getDomainLimit(tier: Tier): number {
  switch (tier) {
    case "free":
      return 1;
    case "pro":
      return 10;
    case "agency":
      return Infinity;
  }
}

export function getCheckFrequency(tier: Tier): number {
  // Returns check interval in hours
  switch (tier) {
    case "free":
      return 24;
    case "pro":
      return 6;
    case "agency":
      return 1;
  }
}
