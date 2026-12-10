import { describe, expect, it } from "vitest";
import { adminReleaseSinglePayoutAction } from "@/features/payouts/actions/admin-release-single-payout";
import { prisma } from "../../helpers/db";
import { captureLogs, logEntries } from "../logs";
import { fake } from "../stripe";
import { releasablePayout } from "./scenario";

const release = (payoutId: string) =>
  adminReleaseSinglePayoutAction({ payoutId });

async function attempt(adopt: boolean) {
  await prisma.selfBilledInvoice.deleteMany({});
  const scenario = await releasablePayout();
  if (adopt) {
    await fake.client.seedTransfer({
      destination: scenario.creator.stripeAccountId,
      amount: 50_000,
      currency: "eur",
      metadata: { payout_id: scenario.payoutId },
    });
    await prisma.payout.update({
      where: { id: scenario.payoutId },
      data: { transferAttemptedAt: new Date() },
    });
  }
  return await Promise.all([
    release(scenario.payoutId),
    release(scenario.payoutId),
  ]);
}

describe("probe", () => {
  for (const adopt of [false, true]) {
    it(`overlap adopt=${adopt}`, async () => {
      const logged = captureLogs();
      const bad = [];
      for (let i = 0; i < 40; i++) {
        const results = await attempt(adopt);
        if (results.some((r) => r?.serverError)) bad.push(results);
      }
      const errors = logEntries(logged)
        .filter((e) => (e.level as number) >= 50)
        .map((e) => JSON.stringify(e).slice(0, 1500));
      expect(
        JSON.stringify({ failed: bad.length, first: bad[0], errors: errors.slice(0, 3) }),
      ).toBe("");
    }, 600_000);
  }
});
