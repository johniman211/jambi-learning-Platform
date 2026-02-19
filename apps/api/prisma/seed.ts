import { PrismaClient, Role } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  // Seed super admin user
  const adminEmail = 'admin@jlp.org';
  const existing = await prisma.user.findUnique({
    where: { emailOrPhone: adminEmail },
  });

  if (!existing) {
    const passwordHash = await argon2.hash('admin123');
    const admin = await prisma.user.create({
      data: {
        name: 'Super Admin',
        emailOrPhone: adminEmail,
        passwordHash,
        role: Role.super_admin,
      },
    });
    console.log(`✅ Super admin created: ${admin.emailOrPhone}`);
  } else {
    console.log(`ℹ️  Super admin already exists: ${existing.emailOrPhone}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
