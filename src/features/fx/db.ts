import { db } from "@/lib/prisma";

type Rates = Record<string, number>;

export const getFxRate = async (base: string) => {
  return await db.fxRate.findUnique({ where: { base } });
};

export const upsertFxRate = async (base: string, rates: Rates) => {
  await db.fxRate.upsert({
    where: { base },
    create: { base, rates, fetchedAt: new Date() },
    update: { rates, fetchedAt: new Date() },
  });
};
