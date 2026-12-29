import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function sync() {
  const brands = await prisma.brand.findMany();
  for (const brand of brands) {
    const existingVendor = await prisma.vendor.findFirst({
      where: { name: brand.name }
    });
    if (!existingVendor) {
      await prisma.vendor.create({
        data: {
          name: brand.name,
          type: 'DISTRIBUTOR',
          status: brand.status,
        }
      });
      console.log(`Created vendor for brand: ${brand.name}`);
    }
  }
  console.log('Sync complete.');
}

sync().catch(console.error).finally(() => prisma.$disconnect());
