import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const baseQuantities: Record<string, Record<string, number>> = {
  'RICKY MARTIN LIVE': { 'Tribuna Est': 36, 'Tribuna Nord': 39, 'Tribuna Sud': 39, 'Tribuna Vest': 36 },
  'IRON MAIDEN - Run For Your Lives World Tour': { 'Tribuna Est': 36, 'Tribuna Nord': 39, 'Tribuna Sud': 39, 'Tribuna Vest': 36 },
  'BEACH, PLEASE! Festival 2026': { 'General Access - 3 Days': 8000, 'VIP Pass - 3 Days': 750 },
  'Untold Festival 2026 - 4 Days Pass': { 'General Access - 4 Days': 12000, 'VIP - 4 Days': 1200 },
  'Imagine Dragons – LOOM World Tour': {
    Standing: 4500,
    Seated: 2500,
    Standard: 3500,
    Premium: 1200,
    VIP: 600,
  },
  'Coldplay World Tour': { Standard: 3500, Premium: 1200, VIP: 600 },
  'Dino Park': { Standard: 500, Premium: 150, VIP: 50 },
  'Untold Festival': { Standard: 6000, Premium: 800, VIP: 200 },
  'Van Gogh Alive': { Standard: 900, Premium: 250, VIP: 80 },
};

async function main() {
  await prisma.seat.updateMany({
    data: { isReserved: false },
  });

  const paidReservationsWithSeats = await prisma.paidReservation.findMany({
    where: { seatId: { not: null } },
    select: { seatId: true },
  });

  const reservedSeatIds = new Set<number>();
  paidReservationsWithSeats.forEach((reservation) => {
    if (reservation.seatId) reservedSeatIds.add(reservation.seatId);
  });

  for (const seatId of reservedSeatIds) {
    await prisma.seat.update({
      where: { id: seatId },
      data: { isReserved: true },
    });
  }

  const ticketTypes = await prisma.ticketType.findMany({
    include: {
      event: true,
      ticketReservations: { select: { id: true } },
      paidReservations: { select: { id: true } },
    },
  });

  for (const ticketType of ticketTypes) {
    let baseQuantity = baseQuantities[ticketType.event.title]?.[ticketType.name];

    if (ticketType.event.hasSeatMap) {
      const seatCount = await prisma.seat.count({
        where: {
          eventId: ticketType.eventId,
          section: ticketType.name,
        },
      });

      if (seatCount > 0) {
        baseQuantity = seatCount;
      }
    }

    if (baseQuantity === undefined) {
      continue;
    }

    const usedQuantity = ticketType.paidReservations.length;
    const availableQuantity = Math.max(0, baseQuantity - usedQuantity);

    await prisma.ticketType.update({
      where: { id: ticketType.id },
      data: { availableQuantity },
    });

    console.log(
      `${ticketType.event.title} / ${ticketType.name}: available=${availableQuantity}, used=${usedQuantity}, base=${baseQuantity}`
    );
  }

  console.log(`Gata. Locuri rezervate sincronizate: ${reservedSeatIds.size}`);
}

main()
  .catch((error) => {
    console.error('Eroare la reconcilierea inventarului:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
