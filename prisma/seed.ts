import { PrismaClient, AdminRole } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import * as dotenv from "dotenv";

dotenv.config();

const prisma = new PrismaClient();

async function main() {
  console.log("🚀 SEED STARTED");

  const adminPassword = process.env.ADMIN_PASSWORD || "kunjsinghal@54321";
  const hashedPassword = await bcrypt.hash(adminPassword, 10);

  await prisma.admin.upsert({
    where: { email: "kunjsinghal@ukadmin.com" },
    update: {
      password: hashedPassword,
      name: "Super Admin",
      role: AdminRole.SUPER_ADMIN,
      isActive: true,
    },
    create: {
      email: "kunjsinghal@ukadmin.com",
      password: hashedPassword,
      name: "Super Admin",
      role: AdminRole.SUPER_ADMIN,
      isActive: true,
    },
  });

  console.log("✅ Admin seeded");

  const testAdminPassword = await bcrypt.hash("admin123", 10);
  await prisma.admin.upsert({
    where: { email: "admin@example.com" },
    update: {
      password: testAdminPassword,
      name: "Test Admin",
      role: AdminRole.ADMIN,
      isActive: true,
    },
    create: {
      email: "admin@example.com",
      password: testAdminPassword,
      name: "Test Admin",
      role: AdminRole.ADMIN,
      isActive: true,
    },
  });
  console.log("✅ Test Admin seeded");

  const newAdminPassword = await bcrypt.hash("admin123", 10);
  await prisma.admin.upsert({
    where: { email: "admin@example2.com" },
    update: {
      password: newAdminPassword,
      name: "New Admin",
      role: AdminRole.ADMIN,
      isActive: true,
    },
    create: {
      email: "admin@example2.com",
      password: newAdminPassword,
      name: "New Admin",
      role: AdminRole.ADMIN,
      isActive: true,
    },
  });
  console.log("✅ New Admin seeded");

  console.log("🎉 SEED COMPLETED SUCCESSFULLY");
}

main()
  .catch((e) => {
    console.error("❌ SEED FAILED:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });