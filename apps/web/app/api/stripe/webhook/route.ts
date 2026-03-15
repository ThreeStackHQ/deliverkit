import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { db, subscriptions, eq } from "@deliverkit/db";
import type Stripe from "stripe";

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature");

  if (!sig) {
    return NextResponse.json({ error: "No signature" }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    const stripe = getStripe();
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error("Webhook signature error:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;
        const tier = session.metadata?.tier as "pro" | "agency" | undefined;

        if (!userId || !tier) break;

        const subscriptionId =
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription?.id;

        let stripeCustomerId: string | undefined;
        if (typeof session.customer === "string") {
          stripeCustomerId = session.customer;
        } else if (session.customer && typeof session.customer === "object") {
          stripeCustomerId = session.customer.id;
        }

        const stripe = getStripe();
        let periodEnd: Date | undefined;

        if (subscriptionId) {
          const stripeSub = await stripe.subscriptions.retrieve(subscriptionId);
          periodEnd = new Date(stripeSub.current_period_end * 1000);
        }

        await db
          .insert(subscriptions)
          .values({
            userId,
            tier,
            status: "active",
            stripeSubscriptionId: subscriptionId,
            stripeCustomerId,
            currentPeriodEnd: periodEnd,
          })
          .onConflictDoUpdate({
            target: subscriptions.userId,
            set: {
              tier,
              status: "active",
              stripeSubscriptionId: subscriptionId,
              stripeCustomerId,
              currentPeriodEnd: periodEnd,
            },
          });
        break;
      }

      case "customer.subscription.updated": {
        const stripeSub = event.data.object as Stripe.Subscription;

        await db
          .update(subscriptions)
          .set({
            status: stripeSub.status === "active" ? "active" : "inactive",
            currentPeriodEnd: new Date(stripeSub.current_period_end * 1000),
          })
          .where(
            eq(subscriptions.stripeSubscriptionId, stripeSub.id)
          );
        break;
      }

      case "customer.subscription.deleted": {
        const stripeSub = event.data.object as Stripe.Subscription;

        await db
          .update(subscriptions)
          .set({
            tier: "free",
            status: "active",
            stripeSubscriptionId: null,
          })
          .where(
            eq(subscriptions.stripeSubscriptionId, stripeSub.id)
          );
        break;
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Webhook processing error:", err);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
