"use server";
import { auth } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { headers } from "next/headers";
import { z } from "zod";
import { ActionError, actionClient } from "./client";

const inputSchema = z.object({
  email: z.email(),
  password: z.string().min(6),
  rememberMe: z.boolean().default(false),
});

export const loginAction = actionClient
  .inputSchema(inputSchema)
  .action(async ({ parsedInput }) => {
    const { email, password, rememberMe } = parsedInput;

    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (session?.user) {
      throw new ActionError("You are already logged in");
    }

    await auth.api.signInEmail({
      body: {
        email,
        password,
        rememberMe,
      },
    });

    logger.info("User logged in successfully");
  });
