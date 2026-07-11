
import { PrismaClient } from '@prisma/client';
import { generateSeatsForLocation } from './src/utils/seatMapTemplates';

const prisma = new PrismaClient();

async function createSeatMapForEvent(event: {
  id: number;
  title: string;
  location: string;
  hasSeatMap: boolean;
}) {
  if (!event.hasSeatMap) {
    return 0;
  }

  const seats = generateSeatsForLocation(event.location);
  const result = await prisma.seat.createMany({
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
  });

  console.log(`💺 ${event.title}: ${result.count} locuri generate`);
  return result.count;
}

async function importNewEvents() {
  console.log('====================================');
  console.log('Importare evenimente noi 2026');
  console.log('====================================\n');

  try {
    
    console.log('📅 Adăugare: RICKY MARTIN LIVE...');
    const event1 = await prisma.event.create({
      data: {
        title: 'RICKY MARTIN LIVE',
        artist: 'Ricky Martin',
        category: 'concert',
        date: new Date('2026-08-15'),
        location: 'Arena Națională, București',
        startTime: '20:00',
        organizer: 'Live Nation România',
        guests: 'Special guests to be announced',
        description: 'Superstarul latin Ricky Martin revine în România cu un concert spectaculos! Pregătește-te să cânți și să dansezi pe hiturile sale legendare precum "Livin\' La Vida Loca", "She Bangs", și multe altele. O experiență muzicală de neuitat!',
        imageUrl: 'https://images.unsplash.com/photo-1501612780327-45045538702b?w=800',
        hasSeatMap: true,
        loyaltyPoints: 150,
      },
    });

    await prisma.ticketType.createMany({
      data: [
        { eventId: event1.id, name: 'General Admission', price: 299.00, availableQuantity: 84 },
        { eventId: event1.id, name: 'VIP', price: 599.00, availableQuantity: 36 },
      ],
    });

    
    console.log('📅 Adăugare: B.U.G. Mafia - 30 de ani de Hip-Hop Românesc...');
    const event2 = await prisma.event.create({
      data: {
        title: 'B.U.G. Mafia - 30 de ani de Hip-Hop Românesc',
        artist: 'B.U.G. Mafia',
        category: 'concert',
        date: new Date('2026-09-20'),
        location: 'Sala Polivalentă BT Arena, Cluj-Napoca',
        startTime: '21:00',
        organizer: 'Live Nation România',
        guests: 'Paraziții, Cheloo',
        description: 'Cei mai influenți rapperi din România sărbătoresc 30 de ani de carieră! Un concert istoric cu cele mai mari hituri ale trupei B.U.G. Mafia. Nu rata această legendă a hip-hop-ului românesc!',
        imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800',
        hasSeatMap: true,
        loyaltyPoints: 200,
      },
    });

    await prisma.ticketType.createMany({
      data: [
        { eventId: event2.id, name: 'Standard', price: 150.00, availableQuantity: 1800 },
        { eventId: event2.id, name: 'Premium', price: 300.00, availableQuantity: 450 },
      ],
    });

    
    console.log('📅 Adăugare: SMILEY @ SALA PALATULUI - "ARMONIE"...');
    const event3 = await prisma.event.create({
      data: {
        title: 'SMILEY @ SALA PALATULUI - "ARMONIE"',
        artist: 'Smiley',
        category: 'concert',
        date: new Date('2026-10-05'),
        location: 'Sala Palatului, București',
        startTime: '20:00',
        organizer: 'Cat Music',
        guests: 'Gina Pistol (Host)',
        description: 'Smiley revine cu turneul "ARMONIE" la Sala Palatului! Cele mai frumoase melodii din cariera artistului, într-un spectacol plin de emoție și energie pozitivă. Vino să cântăm împreună hiturile care ne-au marcat viețile!',
        imageUrl: 'https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?w=800',
        hasSeatMap: true,
        loyaltyPoints: 180,
      },
    });

    await prisma.ticketType.createMany({
      data: [
        { eventId: event3.id, name: 'Category 1', price: 180.00, availableQuantity: 600 },
        { eventId: event3.id, name: 'Category 2', price: 120.00, availableQuantity: 900 },
      ],
    });

    
    console.log('📅 Adăugare: IRON MAIDEN - Run For Your Lives World Tour...');
    const event4 = await prisma.event.create({
      data: {
        title: 'IRON MAIDEN - Run For Your Lives World Tour',
        artist: 'Iron Maiden',
        category: 'concert',
        date: new Date('2026-07-18'),
        location: 'Arena Națională, București',
        startTime: '19:30',
        organizer: 'eMAG Live',
        guests: 'Special opening act TBA',
        description: 'Legendara trupă britanică de heavy metal, Iron Maiden, se întoarce în România cu turneul "Run For Your Lives"! Pregătește-te pentru o seară epică cu Eddie și cele mai iconice piese ale formației. Up the Irons!',
        imageUrl: 'https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=800',
        hasSeatMap: true,
        loyaltyPoints: 250,
      },
    });

    await prisma.ticketType.createMany({
      data: [
        { eventId: event4.id, name: 'Standing', price: 350.00, availableQuantity: 84 },
        { eventId: event4.id, name: 'Golden Circle', price: 500.00, availableQuantity: 36 },
      ],
    });

    
    console.log('📅 Adăugare: BEACH, PLEASE! Festival 2026...');
    const event5 = await prisma.event.create({
      data: {
        title: 'BEACH, PLEASE! Festival 2026',
        artist: 'Various Artists',
        category: 'festival',
        date: new Date('2026-07-10'),
        location: 'Costinești Beach',
        startTime: '16:00',
        organizer: 'Beach Please Productions',
        guests: 'Travis Scott, Central Cee, Offset, Ian, și mulți alții',
        description: 'Cel mai mare festival de muzică hip-hop și trap de pe litoralul românesc revine în 2026! 3 zile de muzică, artă și distracție pe plajă cu cei mai mari artiști internaționali și locali.',
        imageUrl: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800',
        hasSeatMap: false,
        loyaltyPoints: 300,
      },
    });

    await prisma.ticketType.createMany({
      data: [
        { eventId: event5.id, name: 'General Access - 3 Days', price: 599.00, availableQuantity: 8000 },
        { eventId: event5.id, name: 'VIP Pass - 3 Days', price: 1299.00, availableQuantity: 750 },
      ],
    });

    
    console.log('📅 Adăugare: Concert 3 Sud Est @ Hard Rock Cafe...');
    const event6 = await prisma.event.create({
      data: {
        title: 'Concert 3 Sud Est @ Hard Rock Cafe',
        artist: '3 Sud Est',
        category: 'concert',
        date: new Date('2026-08-22'),
        location: 'Hard Rock Cafe, București',
        startTime: '21:00',
        organizer: 'Cat Music',
        guests: 'Alina Eremia',
        description: 'Trupa 3 Sud Est revine cu un concert intim la Hard Rock Cafe București! Hiturile care ne-au unit generații: "Clipa", "Amintirile", "Vorbe" și multe altele într-o atmosferă intimă și plină de energie.',
        imageUrl: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800',
        hasSeatMap: false,
        loyaltyPoints: 120,
      },
    });

    await prisma.ticketType.createMany({
      data: [
        { eventId: event6.id, name: 'General Admission', price: 99.00, availableQuantity: 220 },
        { eventId: event6.id, name: 'VIP Table', price: 250.00, availableQuantity: 30 },
      ],
    });

    
    console.log('📅 Adăugare: Stand up comedy cu Mihai Bobonete - Metamorfoză...');
    const event7 = await prisma.event.create({
      data: {
        title: 'Stand up comedy cu Mihai Bobonete - Metamorfoză',
        artist: 'Mihai Bobonete',
        category: 'stand-up',
        date: new Date('2026-09-12'),
        location: 'Sala Palatului, București',
        startTime: '20:00',
        organizer: 'iabilet.ro',
        guests: null,
        description: 'Mihai Bobonete revine cu un show complet nou: METAMORFOZĂ! 90 de minute de râs în care Mihai își transformă experiențele de viață în cele mai amuzante povești. Un spectacol de stand-up comedy de neuitat!',
        imageUrl: 'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?w=800',
        hasSeatMap: true,
        loyaltyPoints: 100,
      },
    });

    await prisma.ticketType.createMany({
      data: [
        { eventId: event7.id, name: 'Standard', price: 80.00, availableQuantity: 1100 },
        { eventId: event7.id, name: 'Premium', price: 120.00, availableQuantity: 350 },
      ],
    });

    
    console.log('📅 Adăugare: Paraziții - Turneu Național 2026...');
    const event8 = await prisma.event.create({
      data: {
        title: 'Paraziții - Turneu Național 2026',
        artist: 'Paraziții',
        category: 'concert',
        date: new Date('2026-11-14'),
        location: 'Arenele Romane, București',
        startTime: '20:00',
        organizer: '20CM Records',
        guests: 'Vexxatu Vexx, DJ Freakadadisk',
        description: 'Legendele hip-hop-ului românesc, Paraziții, se întorc cu un turneu național de excepție! Cheloo, Ombladon și FreakaDaDisk aduc pe scenă hiturile care au definit o generație. Pură energie underground!',
        imageUrl: 'https://images.unsplash.com/photo-1571330735066-03aaa9429d89?w=800',
        hasSeatMap: false,
        loyaltyPoints: 180,
      },
    });

    await prisma.ticketType.createMany({
      data: [
        { eventId: event8.id, name: 'Access General', price: 120.00, availableQuantity: 2200 },
        { eventId: event8.id, name: 'Golden Circle', price: 250.00, availableQuantity: 450 },
      ],
    });

    
    console.log('📅 Adăugare: Turneu Bitza - 20 de ani de la "Sinuciderea unui înger"...');
    const event9 = await prisma.event.create({
      data: {
        title: 'Turneu Bitza - 20 de ani de la "Sinuciderea unui înger"',
        artist: 'Bitza',
        category: 'concert',
        date: new Date('2026-10-30'),
        location: 'Quantic Club, București',
        startTime: '21:00',
        organizer: 'Cat Music',
        guests: 'Grasu XXL, Maximilian',
        description: 'Trupa Bitza celebrează 20 de ani de la lansarea albumului legendar "Sinuciderea unui înger"! Un concert aniversar cu toate hiturile care au marcat o generație întreagă de fani ai hip-hop-ului românesc.',
        imageUrl: 'https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b?w=800',
        hasSeatMap: false,
        loyaltyPoints: 150,
      },
    });

    await prisma.ticketType.createMany({
      data: [
        { eventId: event9.id, name: 'Standard', price: 90.00, availableQuantity: 350 },
        { eventId: event9.id, name: 'Early Bird', price: 70.00, availableQuantity: 120 },
      ],
    });

    
    console.log('📅 Adăugare: Garden of Lights - Small World...');
    const event10 = await prisma.event.create({
      data: {
        title: 'Garden of Lights - Small World',
        artist: 'Various Artists',
        category: 'expoziție',
        date: new Date('2026-12-01'),
        location: 'Herăstrău Park, București',
        startTime: '18:00',
        organizer: 'Spotlight Events',
        guests: null,
        description: 'O experiență magică de lumini și artă în inima Bucureștiului! Garden of Lights transformă Parcul Herăstrău într-o lume fermecătoare cu instalații interactive de lumini LED, sculpturi luminoase și zone Instagram-worthy. Perfect pentru familii!',
        imageUrl: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800',
        hasSeatMap: false,
        loyaltyPoints: 80,
      },
    });

    await prisma.ticketType.createMany({
      data: [
        { eventId: event10.id, name: 'Adult', price: 45.00, availableQuantity: 1200 },
        { eventId: event10.id, name: 'Child (3-12 years)', price: 25.00, availableQuantity: 500 },
      ],
    });

    
    console.log('📅 Adăugare: Untold Festival 2026 - 4 Days Pass...');
    const event11 = await prisma.event.create({
      data: {
        title: 'Untold Festival 2026 - 4 Days Pass',
        artist: 'Martin Garrix, David Guetta, Armin van Buuren',
        category: 'festival',
        date: new Date('2026-08-02'),
        location: 'Cluj Arena, Cluj-Napoca',
        startTime: '16:00',
        organizer: 'Untold Production',
        guests: 'Peste 200 de artiști internaționali',
        description: 'Cel mai mare festival de muzică electronică din România revine cu o ediție spectaculoasă! 4 zile de muzică non-stop cu cei mai mari DJ-i ai planetei, producții scenice uimitoare și o atmosferă magică!',
        imageUrl: 'https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?w=800',
        hasSeatMap: false,
        loyaltyPoints: 400,
      },
    });

    await prisma.ticketType.createMany({
      data: [
        { eventId: event11.id, name: 'General Access - 4 Days', price: 799.00, availableQuantity: 12000 },
        { eventId: event11.id, name: 'VIP - 4 Days', price: 1999.00, availableQuantity: 1200 },
      ],
    });

    
    console.log('📅 Adăugare: Imagine Dragons – LOOM World Tour...');
    const event12 = await prisma.event.create({
      data: {
        title: 'Imagine Dragons – LOOM World Tour',
        artist: 'Imagine Dragons',
        category: 'concert',
        date: new Date('2026-08-16'),
        location: 'Romexpo, București',
        startTime: '20:00',
        organizer: 'Live Nation România',
        guests: 'Special guest TBA',
        description: 'Imagine Dragons ajung în România cu turneul LOOM World Tour! Trăiește live hiturile "Radioactive", "Believer", "Thunder" și noile piese de pe albumul LOOM. Concert live cu efecte speciale care definesc o eră!',
        imageUrl: 'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=800',
        hasSeatMap: true,
        loyaltyPoints: 250,
      },
    });

    await prisma.ticketType.createMany({
      data: [
        { eventId: event12.id, name: 'Standing', price: 280.00, availableQuantity: 4500 },
        { eventId: event12.id, name: 'Seated', price: 350.00, availableQuantity: 2500 },
        { eventId: event12.id, name: 'VIP', price: 650.00, availableQuantity: 600 },
      ],
    });

    console.log('\n💺 Generare hărți de locuri pentru evenimentele cu seat map...');
    const generatedSeats = await Promise.all([
      createSeatMapForEvent(event1),
      createSeatMapForEvent(event2),
      createSeatMapForEvent(event3),
      createSeatMapForEvent(event4),
      createSeatMapForEvent(event5),
      createSeatMapForEvent(event6),
      createSeatMapForEvent(event7),
      createSeatMapForEvent(event8),
      createSeatMapForEvent(event9),
      createSeatMapForEvent(event10),
      createSeatMapForEvent(event11),
      createSeatMapForEvent(event12),
    ]);
    const totalSeats = generatedSeats.reduce((total, count) => total + count, 0);

    console.log('\n====================================');
    console.log('✅ Import REUȘIT!');
    console.log('====================================');
    console.log('Au fost adăugate 12 evenimente noi cu date după iulie 2026');
    console.log('Fiecare eveniment are 2-3 tipuri de bilete configurate');
    console.log(`Au fost generate ${totalSeats} locuri pentru evenimentele cu hartă`);
    console.log('====================================\n');

  } catch (error: any) {
    console.error('\n====================================');
    console.error('❌ EROARE la import!');
    console.error('====================================');
    console.error('Detalii:', error.message);
    console.error('\nDacă evenimentele există deja, este normal.');
    console.error('Șterge evenimentele duplicate sau folosește un nume diferit.\n');
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}


importNewEvents()
  .then(() => {
    console.log('✨ Process finalizat cu succes!');
  })
  .catch((error) => {
    console.error('❌ Process terminat cu eroare:', error.message);
  });

