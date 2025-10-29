
import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  
  console.log('🗑️  Clearing existing data...');
  await prisma.ticketReservation.deleteMany();
  await prisma.paidReservation.deleteMany();
  await prisma.wishlist.deleteMany();
  await prisma.seat.deleteMany();
  await prisma.ticketType.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();

  
  
  
  console.log('👥 Creating users...');
  
  const adminPassword = await bcrypt.hash('Admin123!', 10);
  const userPassword = await bcrypt.hash('Parola1', 10);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@test.com',
      password: adminPassword,
      roles: [Role.ADMIN, Role.USER],
    },
  });

  const ioana = await prisma.user.create({
    data: {
      email: 'ioana@email.com',
      password: userPassword,
      roles: [Role.USER],
    },
  });

  console.log(`✅ Created users: admin@test.com, ioana@email.com`);

  
  
  
  console.log('🎵 Creating events...');

  
  const phantom = await prisma.event.create({
    data: {
      title: 'The Phantom of the Opera',
      artist: 'Andrew Lloyd Webber',
      category: 'Concert',
      date: new Date('2025-12-15T19:00:00Z'),
      location: 'Teatrul National Bucuresti',
      startTime: '19:00',
      organizer: 'Events SRL',
      guests: 'Orchestra Nationala',
      description: 'O adaptare spectaculoasă a celebrului musical cu o distribuție internațională...',
      imageUrl: 'https://via.placeholder.com/400x300/9b59b6/ffffff?text=Phantom',
      hasSeatMap: true,
      loyaltyPoints: 150,
    },
  });

  
  const testEvent = await prisma.event.create({
    data: {
      title: 'Test Event Interceptor',
      artist: 'Various Artists',
      category: 'Concert',
      date: new Date('2025-12-31T20:00:00Z'),
      location: 'Test Venue',
      startTime: '20:00',
      organizer: 'Test Organizer',
      guests: '',
      description: 'Test description for event...',
      imageUrl: 'https://via.placeholder.com/400x300/3498db/ffffff?text=Test+Event',
      hasSeatMap: false,
      loyaltyPoints: 50,
    },
  });

  
  const rockFestival = await prisma.event.create({
    data: {
      title: 'Rock Festival 2026',
      artist: 'Metallica',
      category: 'Festival',
      date: new Date('2026-07-20T18:00:00Z'),
      location: 'Bucharest Arena',
      startTime: '18:00',
      organizer: 'Rock Events',
      guests: 'Iron Maiden, AC/DC',
      description: 'Amazing rock festival...',
      imageUrl: 'https://via.placeholder.com/400x300/e74c3c/ffffff?text=Rock+Festival',
      hasSeatMap: true,
      loyaltyPoints: 200,
    },
  });

  
  const concertRock = await prisma.event.create({
    data: {
      title: 'Concert Rock 2026',
      artist: 'Metallica',
      category: 'Concert',
      date: new Date('2026-06-15T19:00:00Z'),
      location: 'Arena Nationala',
      startTime: '19:00',
      organizer: 'Rock Concerts SRL',
      guests: '',
      description: 'Concert extraordinar Metallica - World Tour 2026...',
      imageUrl: 'https://via.placeholder.com/400x300/f39c12/ffffff?text=Concert+Rock',
      hasSeatMap: true,
      loyaltyPoints: 100,
    },
  });

  console.log(`✅ Created ${4} events`);

  
  
  
  console.log('🎫 Creating ticket types...');

  
  await prisma.ticketType.createMany({
    data: [
      { eventId: phantom.id, name: 'VIP', price: 350, availableQuantity: 50 },
      { eventId: phantom.id, name: 'Standard', price: 150, availableQuantity: 200 },
    ],
  });

  
  await prisma.ticketType.createMany({
    data: [
      { eventId: testEvent.id, name: 'General Admission', price: 100, availableQuantity: 500 },
    ],
  });

  
  await prisma.ticketType.createMany({
    data: [
      { eventId: rockFestival.id, name: 'VIP', price: 550, availableQuantity: 100 },
      { eventId: rockFestival.id, name: 'Standard', price: 200, availableQuantity: 300 },
    ],
  });

  
  await prisma.ticketType.createMany({
    data: [
      { eventId: concertRock.id, name: 'VIP', price: 450, availableQuantity: 80 },
      { eventId: concertRock.id, name: 'Standard', price: 180, availableQuantity: 250 },
    ],
  });

  console.log(`✅ Created ticket types for all events`);

  
  
  
  console.log('💺 Creating seats...');

  
  const phantomSeats: Array<{
    eventId: number;
    label: string;
    x: number;
    y: number;
    isReserved: boolean;
    price?: number;
    section?: string;
  }> = [];
  
  for (let row = 0; row < 3; row++) {
    const rowLetter = String.fromCharCode(65 + row); 
    for (let seat = 1; seat <= 15; seat++) {
      phantomSeats.push({
        eventId: phantom.id,
        label: `${rowLetter}${seat}`,
        x: seat * 50,
        y: row * 60,
        isReserved: false,
        price: 350,
        section: 'VIP',
      });
    }
  }
  
  for (let row = 3; row < 8; row++) {
    const rowLetter = String.fromCharCode(65 + row); 
    for (let seat = 1; seat <= 20; seat++) {
      phantomSeats.push({
        eventId: phantom.id,
        label: `${rowLetter}${seat}`,
        x: seat * 50,
        y: row * 60,
        isReserved: false,
        price: 150,
        section: 'Standard',
      });
    }
  }
  await prisma.seat.createMany({ data: phantomSeats });

  
  const rockSeats: Array<{
    eventId: number;
    label: string;
    x: number;
    y: number;
    isReserved: boolean;
    price?: number;
    section?: string;
  }> = [];
  
  for (let row = 0; row < 2; row++) {
    const rowLetter = String.fromCharCode(65 + row); 
    for (let seat = 1; seat <= 20; seat++) {
      rockSeats.push({
        eventId: rockFestival.id,
        label: `${rowLetter}${seat}`,
        x: seat * 60,
        y: row * 70,
        isReserved: false,
        section: 'VIP',
      });
    }
  }
  
  for (let row = 2; row < 6; row++) {
    const rowLetter = String.fromCharCode(65 + row); 
    for (let seat = 1; seat <= 25; seat++) {
      rockSeats.push({
        eventId: rockFestival.id,
        label: `${rowLetter}${seat}`,
        x: seat * 60,
        y: row * 70,
        isReserved: false,
        section: 'Standard',
      });
    }
  }
  await prisma.seat.createMany({ data: rockSeats });

  
  const concertSeats: Array<{
    eventId: number;
    label: string;
    x: number;
    y: number;
    isReserved: boolean;
    price?: number;
    section?: string;
  }> = [];
  for (let row = 0; row < 10; row++) {
    const rowLetter = String.fromCharCode(65 + row); 
    for (let seat = 1; seat <= 30; seat++) {
      concertSeats.push({
        eventId: concertRock.id,
        label: `${rowLetter}${seat}`,
        x: seat * 50,
        y: row * 60,
        isReserved: false,
      });
    }
  }
  await prisma.seat.createMany({ data: concertSeats });

  console.log(`✅ Created ${phantomSeats.length + rockSeats.length + concertSeats.length} seats`);

  
  
  
  console.log('📝 Creating sample reservation...');

  
  const seatB1 = await prisma.seat.findFirst({
    where: {
      eventId: rockFestival.id,
      label: 'B1',
    },
  });

  
  const standardTicket = await prisma.ticketType.findFirst({
    where: {
      eventId: rockFestival.id,
      name: 'Standard',
    },
  });

  if (seatB1 && standardTicket) {
    
    await prisma.seat.update({
      where: { id: seatB1.id },
      data: { isReserved: true },
    });

    
    await prisma.ticketReservation.create({
      data: {
        userId: ioana.id,
        eventId: rockFestival.id,
        seatId: seatB1.id,
        ticketTypeId: standardTicket.id,
        loyaltyPointsGranted: rockFestival.loyaltyPoints,
      },
    });

    console.log(`✅ Created sample reservation: Ioana -> Rock Festival 2026, Seat B1`);
  }

  
  
  
  console.log('\n✨ Database seeding completed successfully!\n');
  console.log('📊 Summary:');
  console.log(`   - Users: 2 (admin@test.com, ioana@email.com)`);
  console.log(`   - Events: 4`);
  console.log(`   - Ticket Types: 8`);
  console.log(`   - Seats: ${phantomSeats.length + rockSeats.length + concertSeats.length}`);
  console.log(`   - Reservations: 1 (Ioana - Rock Festival B1)`);
  console.log('\n🔑 Login credentials:');
  console.log(`   Admin: admin@test.com / Admin123!`);
  console.log(`   User:  ioana@email.com / Parola1`);
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });


