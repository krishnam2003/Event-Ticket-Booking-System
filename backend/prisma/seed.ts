import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import { PrismaClient, Role, EventStatus } from '@prisma/client';

dotenv.config();

const prisma = new PrismaClient();

async function seed(): Promise<void> {
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const adminName = process.env.SEED_ADMIN_NAME?.trim() || 'Platform Administrator';

  if (!adminEmail || !adminPassword) {
    throw new Error(
      'SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD environment variables are required to run seed.',
    );
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      role: Role.ADMIN,
    },
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: Role.ADMIN,
    },
  });

  console.info(`Admin user ensured: ${admin.email} (${admin.role})`);

  const existingEventCount = await prisma.event.count();
  if (existingEventCount === 0) {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    await prisma.event.createMany({
      data: [
        {
          title: 'Global Tech & AI Summit 2027',
          description:
            'Two days of keynote talks, live architecture workshops, and networking with engineering leaders.',
          category: 'Technology',
          venue: 'Moscone West Convention Center',
          city: 'San Francisco',
          eventDate: new Date(now + 14 * dayMs),
          totalSeats: 250,
          availableSeats: 250,
          ticketPrice: '149.00',
          imageUrl:
            'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
          status: EventStatus.ACTIVE,
        },
        {
          title: 'Midnight Symphony Under the Stars',
          description:
            'An open-air orchestral performance featuring modern film scores and classical masterpieces.',
          category: 'Music',
          venue: 'Hollywood Bowl Amphitheater',
          city: 'Los Angeles',
          eventDate: new Date(now + 21 * dayMs),
          totalSeats: 180,
          availableSeats: 180,
          ticketPrice: '89.50',
          imageUrl:
            'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1200&q=80',
          status: EventStatus.ACTIVE,
        },
        {
          title: 'Design Systems & Product Craft Conference',
          description:
            'Deep dives into accessibility, component tokens, and high-velocity product design teams.',
          category: 'Design',
          venue: 'Javits North Hall',
          city: 'New York',
          eventDate: new Date(now + 30 * dayMs),
          totalSeats: 120,
          availableSeats: 120,
          ticketPrice: '119.00',
          imageUrl:
            'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=80',
          status: EventStatus.ACTIVE,
        },
        {
          title: 'Metro Championship Finals Night',
          description:
            'High-energy championship showdown with courtside entertainment and fan hospitality zones.',
          category: 'Sports',
          venue: 'United Arena',
          city: 'Chicago',
          eventDate: new Date(now + 10 * dayMs),
          totalSeats: 400,
          availableSeats: 400,
          ticketPrice: '75.00',
          imageUrl:
            'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1200&q=80',
          status: EventStatus.ACTIVE,
        },
        {
          title: 'Artisan Culinary & Wine Tasting Festival',
          description:
            'Curated tasting booths from 40 regional chefs, sommeliers, and independent roasters.',
          category: 'Food & Drink',
          venue: 'Waterfront Pavilion',
          city: 'Seattle',
          eventDate: new Date(now + 25 * dayMs),
          totalSeats: 150,
          availableSeats: 150,
          ticketPrice: '65.00',
          imageUrl:
            'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1200&q=80',
          status: EventStatus.ACTIVE,
        },
      ],
    });
    console.info('Seeded 5 initial sample events.');
  } else {
    console.info(`Skipped sample events seed (${existingEventCount} events already present).`);
  }
}

seed()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
