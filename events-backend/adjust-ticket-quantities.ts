import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const realisticQuantities: Record<string, Record<string, number>> = {
  'The Phantom of the Opera': {
    VIP: 45,
    Standard: 100,
  },
  'Test Event Interceptor': {
    'General Admission': 120,
  },
  'Rock Festival 2026': {
    VIP: 40,
    Standard: 100,
  },
  'Concert Rock 2026': {
    VIP: 60,
    Standard: 240,
  },
  'RICKY MARTIN LIVE': {
    'General Admission': 84,
    VIP: 36,
  },
  'B.U.G. Mafia - 30 de ani de Hip-Hop Românesc': {
    Standard: 1800,
    Premium: 450,
  },
  'SMILEY @ SALA PALATULUI - "ARMONIE"': {
    'Category 1': 600,
    'Category 2': 900,
  },
  'IRON MAIDEN - Run For Your Lives World Tour': {
    Standing: 84,
    'Golden Circle': 36,
  },
  'BEACH, PLEASE! Festival 2026': {
    'General Access - 3 Days': 8000,
    'VIP Pass - 3 Days': 750,
  },
  'Concert 3 Sud Est @ Hard Rock Cafe': {
    'General Admission': 220,
    'VIP Table': 30,
  },
  'Stand up comedy cu Mihai Bobonete - Metamorfoză': {
    Standard: 1100,
    Premium: 350,
  },
  'Paraziții - Turneu Național 2026': {
    'Access General': 2200,
    'Golden Circle': 450,
  },
  'Turneu Bitza - 20 de ani de la "Sinuciderea unui înger"': {
    Standard: 350,
    'Early Bird': 120,
  },
  'Garden of Lights - Small World': {
    Adult: 1200,
    'Child (3-12 years)': 500,
  },
  'Untold Festival 2026 - 4 Days Pass': {
    'General Access - 4 Days': 12000,
    'VIP - 4 Days': 1200,
  },
  'Imagine Dragons – LOOM World Tour': {
    Standing: 4500,
    Seated: 2500,
    Standard: 3500,
    Premium: 1200,
    VIP: 600,
  },
  'Coldplay World Tour': {
    Standard: 3500,
    Premium: 1200,
    VIP: 600,
  },
  'Dino Park': {
    Standard: 500,
    Premium: 150,
    VIP: 50,
  },
  Hamlet: {
    Standard: 180,
    Premium: 70,
    VIP: 30,
  },
  'Lacul Lebedelor': {
    Standard: 250,
    Premium: 100,
    VIP: 30,
  },
  'O scrisoare pierdută': {
    Standard: 200,
    Premium: 80,
    VIP: 20,
  },
  'Untold Festival': {
    Standard: 6000,
    Premium: 800,
    VIP: 200,
  },
  'Van Gogh Alive': {
    Standard: 900,
    Premium: 250,
    VIP: 80,
  },
};

async function main() {
  let updatedCount = 0;

  for (const [eventTitle, ticketTypes] of Object.entries(realisticQuantities)) {
    const events = await prisma.event.findMany({
      where: { title: eventTitle },
      select: {
        id: true,
        title: true,
        ticketTypes: {
          select: { id: true, name: true, availableQuantity: true },
        },
      },
    });

    if (events.length === 0) {
      console.warn(`Eveniment negăsit: ${eventTitle}`);
      continue;
    }

    for (const event of events) {
      for (const [ticketName, availableQuantity] of Object.entries(ticketTypes)) {
        const ticketType = event.ticketTypes.find((ticket) => ticket.name === ticketName);

        if (!ticketType) {
          continue;
        }

        await prisma.ticketType.update({
          where: { id: ticketType.id },
          data: { availableQuantity },
        });

        updatedCount++;
        console.log(
          `${event.title} / ${ticketName}: ${ticketType.availableQuantity} -> ${availableQuantity}`
        );
      }
    }
  }

  console.log(`Gata. Tipuri de bilete actualizate: ${updatedCount}`);
}

main()
  .catch((error) => {
    console.error('Eroare la ajustarea biletelor:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
