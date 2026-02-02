"use server";

import { auth } from "@/lib/auth";

async function createAdminUser({
  name,
  password,
  email,
}: {
  name: string;
  password: string;
  email: string;
}) {
  await auth.api.createUser({
    body: {
      name,
      password,
      email,
      role: "admin",
    },
  });
}

(async () => {
  await createAdminUser({
    name: "Admin User",
    password: "123456",
    email: "admin@eggflame.com",
  });
})();
