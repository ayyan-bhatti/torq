import { config as loadEnv } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

loadEnv({ path: ".env.local" });

/** The account that owns this deployment. */
const OWNER_EMAIL = "ayyanjpf@gmail.com";

async function main() {
  const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DIRECT_URL / DATABASE_URL is not set");

  const prisma = new PrismaClient({ adapter: new PrismaPg(connectionString) });

  try {
    // `public.users` rows are created by the on_auth_user_created trigger, and
    // `id` has to match the auth.users UUID — so the row cannot be conjured
    // here. Promote it if it exists; otherwise the migration's trigger will
    // assign the role when this account signs up.
    const updated = await prisma.user.updateMany({
      where: { email: OWNER_EMAIL, role: { not: "owner" } },
      data: { role: "owner" },
    });

    if (updated.count > 0) {
      console.log(`✓ Promoted ${OWNER_EMAIL} to owner.`);
      return;
    }

    const existing = await prisma.user.findUnique({
      where: { email: OWNER_EMAIL },
      select: { role: true },
    });

    if (existing) {
      console.log(`✓ ${OWNER_EMAIL} is already owner. Nothing to do.`);
    } else {
      console.warn(
        `! No account found for ${OWNER_EMAIL}. Sign up with that address and ` +
          `the signup trigger will assign the owner role automatically — or ` +
          `re-run this seed afterwards.`
      );
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
