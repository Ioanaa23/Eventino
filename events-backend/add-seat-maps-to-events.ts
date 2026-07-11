import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

type SeatInput = {
  label: string;
  x: number;
  y: number;
  isReserved: boolean;
  price: number;
  section: string;
};

function buildConcertSeats(config: {
  vipPrefix: string;
  standardPrefix: string;
  vipPrice: number;
  standardPrice: number;
}): SeatInput[] {
  const seats: SeatInput[] = [];

  for (let row = 0; row < 3; row++) {
    for (let seat = 1; seat <= 12; seat++) {
      seats.push({
        label: `${config.vipPrefix}${row + 1}-${seat}`,
        x: seat * 55,
        y: row * 65,
        isReserved: false,
        price: config.vipPrice,
        section: 'VIP / Golden Circle',
      });
    }
  }

  for (let row = 0; row < 6; row++) {
    const rowLetter = String.fromCharCode(65 + row);
    for (let seat = 1; seat <= 14; seat++) {
      seats.push({
        label: `${config.standardPrefix}${rowLetter}${seat}`,
        x: seat * 55,
        y: (row + 4) * 65,
        isReserved: false,
        price: config.standardPrice,
        section: 'Standard / Standing',
      });
    }
  }

  return seats;
}

async function upsertSeatMap(eventTitle: string, seats: SeatInput[]) {
  const event = await prisma.event.findFirst({
    where: { title: eventTitle },
    select: { id: true, title: true },
  });

  if (!event) {
    console.warn(`Event not found: ${eventTitle}`);
    return 0;
  }

  await prisma.event.update({
    where: { id: event.id },
    data: { hasSeatMap: true },
  });

  const result = await prisma.seat.createMany({
    data: seats.map((seat) => ({
      ...seat,
      eventId: event.id,
    })),
    skipDuplicates: true,
  });

  console.log(`${event.title}: hasSeatMap=true, ${result.count} locuri noi create`);
  return result.count;
}

async function main() {
  const rickySeats = buildConcertSeats({
    vipPrefix: 'VIP',
    standardPrefix: 'R',
    vipPrice: 599,
    standardPrice: 299,
  });

  const ironMaidenSeats = buildConcertSeats({
    vipPrefix: 'GC',
    standardPrefix: 'IM',
    vipPrice: 500,
    standardPrice: 350,
  });

  const totalCreated =
    (await upsertSeatMap('RICKY MARTIN LIVE', rickySeats)) +
    (await upsertSeatMap('IRON MAIDEN - Run For Your Lives World Tour', ironMaidenSeats));

  console.log(`Gata. Total locuri noi create: ${totalCreated}`);
}

main()
  .catch((error) => {
    console.error('Eroare la adăugarea hărților de locuri:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
