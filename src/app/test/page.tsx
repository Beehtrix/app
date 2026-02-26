import { db } from "@/lib/prisma";

async function testDb() {
  try {
    const user = await db.user.findFirst();
    return { success: true, data: user };
  } catch (error) {
    return { success: false, error };
  }
}

async function TestPage() {
  const result = await testDb();
  return <div>{JSON.stringify(result, null, 2)}</div>;
}

export default TestPage;
