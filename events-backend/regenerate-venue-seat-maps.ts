import { PrismaClient } from '@prisma/client';
import { generateSeatsForLocation, getVenueType } from './src/utils/seatMapTemplates';

const prisma = new PrismaClient();

async function main() {
  const events = await prisma.event.findMany({
    where: { hasSeatMap: true },
    select: {
      id: true,
      title: true,
      location: true,
      _count: {
        select: { seats: true },
      },
    },
  });

  let updatedEvents = 0;

  for (const event of events) {
    const venueType = getVenueType(event.location);

    if (venueType === 'default') {
      continue;
    }

    const existingSeatReservations = await prisma.ticketReservation.count({
      where: {
        eventId: event.id,
        seatId: { not: null },
      },
    });

    const existingPaidSeatReservations = await prisma.paidReservation.count({
      where: {
        eventId: event.id,
        seatId: { not: null },
      },
    });

    if (existingSeatReservations > 0 || existingPaidSeatReservations > 0) {
      console.warn(
        `${event.title}: harta nu a fost regenerată pentru că există rezervări pe locuri`
      );
      continue;
    }

    const seats = generateSeatsForLocation(event.location);

    await prisma.$transaction([
      prisma.seat.deleteMany({ where: { eventId: event.id } }),
      prisma.seat.createMany({
        data: seats.map((seat) => ({
          eventId: event.id,
          label: seat.label,
          x: seat.x,
          y: seat.y,
          price: seat.price ?? null,
          section: seat.section ?? null,
          isReserved: false,
        })),
        skipDuplicates: true,
      }),
    ]);

    updatedEvents++;
    console.log(
      `${event.title}: ${event._count.seats} -> ${seats.length} locuri (${venueType})`
    );
  }

  console.log(`Gata. Hărți regenerate: ${updatedEvents}`);
}

main()
  .catch((error) => {
    console.error('Eroare la regenerarea hărților:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
