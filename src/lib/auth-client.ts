import {
  adminClient,
  inferOrgAdditionalFields,
  organizationClient,
} from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import type { Auth } from "./auth";

export const authClient = createAuthClient({
  plugins: [
    adminClient(),
    organizationClient({ schema: inferOrgAdditionalFields<Auth>() }),
  ],
});

export const {
  signIn,
  signUp,
  signOut,
  useSession,
  getSession,
  revokeSession,
  revokeSessions,
} = authClient;
