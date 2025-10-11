import { PrismaClient, UserRole, UserStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin user
  const admin = await prisma.user.upsert({
    where: { phone: '+79001234567' },
    update: {},
    create: {
      phone: '+79001234567',
      email: 'admin@pravovoi-vyhod.ru',
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      firstName: 'Администратор',
      lastName: 'Системы',
      settings: {
        create: {
          emailNotifications: true,
          smsNotifications: false,
          language: 'ru',
          theme: 'light',
        },
      },
    },
  });

  console.log('✅ Admin user created:', admin.phone);

  // Create test lawyer
  const lawyer = await prisma.user.upsert({
    where: { phone: '+79009876543' },
    update: {},
    create: {
      phone: '+79009876543',
      email: 'lawyer@pravovoi-vyhod.ru',
      role: UserRole.LAWYER,
      status: UserStatus.ACTIVE,
      firstName: 'Иван',
      lastName: 'Юристов',
      settings: {
        create: {
          emailNotifications: true,
        },
      },
    },
  });

  console.log('✅ Lawyer user created:', lawyer.phone);

  // Create test client
  const client = await prisma.user.upsert({
    where: { phone: '+79005555555' },
    update: {},
    create: {
      phone: '+79005555555',
      email: 'client@example.com',
      role: UserRole.CLIENT,
      status: UserStatus.ACTIVE,
      firstName: 'Петр',
      lastName: 'Клиентов',
      client: {
        create: {
          birthDate: new Date('1980-01-01'),
          inn: '123456789012',
          registrationAddress: 'г. Ярославль, ул. Тестовая, д.1',
          totalDebt: 500000,
        },
      },
      settings: {
        create: {
          emailNotifications: true,
        },
      },
    },
  });

  console.log('✅ Client user created:', client.phone);

  console.log('✨ Seeding completed!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
