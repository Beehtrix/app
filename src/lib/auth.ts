import { betterAuth, LiteralString } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { admin, organization } from "better-auth/plugins";
import { prisma } from "./prisma";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "mongodb",
  }),
  appName: "Eggflame",
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
  },
  plugins: [
    admin(),
    organization({
      allowUserToCreateOrganization: false,
      schema: {
        organization: {
          additionalFields: {
            type: {
              type: new Array<LiteralString>("brand", "creator"),
              required: true,
              defaultValue: "creator",
            },
          },
        },
      },
    }),
  ],
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // 1 day
  },
  rateLimit: {
    enabled: true,
    window: 60, // 1 minute
    max: 10, // 10 requests per minute
  },
});

export type Auth = typeof auth;
