import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/prisma";

export const updateUser = async (id: string, data: Prisma.UserUpdateInput) => {
  return await db.user.update({
    where: { id },
    data,
  });
};

export const hasPassword = async (userId: string) => {
  const account = await db.account.findFirst({
    where: { userId, providerId: "credential" },
    select: { id: true },
  });
  return !!account;
};
