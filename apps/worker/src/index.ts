import "dotenv/config";
import { createDnsWorker } from "./dns-checker";
import { createBlacklistWorker } from "./blacklist-checker";
import { createAlertWorker } from "./alert-sender";
import { dnsCheckQueue, blacklistQueue } from "./queues";
import { db, domains } from "@deliverkit/db";

async function queueAllDomains(): Promise<void> {
  const allDomains = await db
    .select({ id: domains.id, domain: domains.domain })
    .from(domains);

  console.log(`[Scheduler] Queuing checks for ${allDomains.length} domain(s)`);

  for (const d of allDomains) {
    await dnsCheckQueue.add("dns-check", {
      domainId: d.id,
      domain: d.domain,
    });
    await blacklistQueue.add("blacklist-check", {
      domainId: d.id,
      domain: d.domain,
    });
  }
}

async function scheduleCronJobs(): Promise<void> {
  // DNS check every 6 hours
  await dnsCheckQueue.upsertJobScheduler(
    "dns-check-cron",
    { every: 6 * 60 * 60 * 1000 },
    { name: "cron-dns-trigger", data: { trigger: "cron" } }
  );

  // Blacklist check every 1 hour
  await blacklistQueue.upsertJobScheduler(
    "blacklist-check-cron",
    { every: 60 * 60 * 1000 },
    { name: "cron-blacklist-trigger", data: { trigger: "cron" } }
  );

  console.log("[Scheduler] Cron jobs scheduled (DNS: 6h, Blacklist: 1h)");
}

async function main(): Promise<void> {
  console.log("[Worker] DeliverKit worker starting...");

  const dnsWorker = createDnsWorker();
  const blacklistWorker = createBlacklistWorker();
  const alertWorker = createAlertWorker();

  dnsWorker.on("completed", (job) => {
    console.log(`[DNS] Job ${job.id} completed`);
  });
  dnsWorker.on("failed", (job, err) => {
    console.error(`[DNS] Job ${job?.id} failed:`, err.message);
  });

  blacklistWorker.on("completed", (job) => {
    console.log(`[Blacklist] Job ${job.id} completed`);
  });
  blacklistWorker.on("failed", (job, err) => {
    console.error(`[Blacklist] Job ${job?.id} failed:`, err.message);
  });

  alertWorker.on("failed", (job, err) => {
    console.error(`[Alert] Job ${job?.id} failed:`, err.message);
  });

  await scheduleCronJobs();
  await queueAllDomains();

  // Graceful shutdown
  const shutdown = async (signal: string): Promise<void> => {
    console.log(`[Worker] Received ${signal}, shutting down gracefully...`);
    await dnsWorker.close();
    await blacklistWorker.close();
    await alertWorker.close();
    await dnsCheckQueue.close();
    await blacklistQueue.close();
    process.exit(0);
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));

  console.log("[Worker] Workers running. Press Ctrl+C to stop.");
}

main().catch((err: unknown) => {
  console.error("[Worker] Fatal error:", err);
  process.exit(1);
});
