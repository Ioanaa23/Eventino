import { CreateSeatRequest } from '../types';

type VenueType = 'arena-nationala' | 'sala-palatului' | 'default';

type SeatTemplate = CreateSeatRequest & {
  isReserved?: boolean;
};

function normalizeLocation(location: string): string {
  return location
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function getVenueType(location: string): VenueType {
  const normalized = normalizeLocation(location);

  if (normalized.includes('arena nationala')) {
    return 'arena-nationala';
  }

  if (normalized.includes('sala palatului')) {
    return 'sala-palatului';
  }

  return 'default';
}

function createCurvedBlock(config: {
  section: string;
  labelPrefix: string;
  rows: number;
  seatsPerRow: number;
  startX: number;
  startY: number;
  xGap: number;
  yGap: number;
  curve?: number;
  price: number;
}): SeatTemplate[] {
  const seats: SeatTemplate[] = [];

  for (let row = 0; row < config.rows; row++) {
    const rowLetter = String.fromCharCode(65 + row);
    const rowCurve = config.curve ? Math.abs(row - config.rows / 2) * config.curve : 0;

    for (let seat = 1; seat <= config.seatsPerRow; seat++) {
      seats.push({
        label: `${config.labelPrefix}${rowLetter}${seat}`,
        x: Math.round(config.startX + seat * config.xGap + rowCurve),
        y: Math.round(config.startY + row * config.yGap),
        section: config.section,
        price: config.price,
      });
    }
  }

  return seats;
}

function generateSalaPalatuluiSeats(): SeatTemplate[] {
  return [
    ...createCurvedBlock({
      section: 'Parter Central',
      labelPrefix: 'PC',
      rows: 8,
      seatsPerRow: 18,
      startX: 260,
      startY: 250,
      xGap: 18,
      yGap: 18,
      price: 180,
    }),
    ...createCurvedBlock({
      section: 'Parter Stanga',
      labelPrefix: 'PS',
      rows: 7,
      seatsPerRow: 8,
      startX: 110,
      startY: 245,
      xGap: 16,
      yGap: 18,
      curve: 5,
      price: 140,
    }),
    ...createCurvedBlock({
      section: 'Parter Dreapta',
      labelPrefix: 'PD',
      rows: 7,
      seatsPerRow: 8,
      startX: 610,
      startY: 245,
      xGap: 16,
      yGap: 18,
      curve: -5,
      price: 140,
    }),
    ...createCurvedBlock({
      section: 'Balcon Central',
      labelPrefix: 'BC',
      rows: 7,
      seatsPerRow: 16,
      startX: 275,
      startY: 85,
      xGap: 18,
      yGap: 17,
      price: 120,
    }),
    ...createCurvedBlock({
      section: 'Balcon Stanga',
      labelPrefix: 'BS',
      rows: 6,
      seatsPerRow: 9,
      startX: 95,
      startY: 80,
      xGap: 16,
      yGap: 17,
      curve: 6,
      price: 100,
    }),
    ...createCurvedBlock({
      section: 'Balcon Dreapta',
      labelPrefix: 'BD',
      rows: 6,
      seatsPerRow: 9,
      startX: 610,
      startY: 80,
      xGap: 16,
      yGap: 17,
      curve: -6,
      price: 100,
    }),
  ];
}

function generateArenaNationalaSeats(): SeatTemplate[] {
  const seats: SeatTemplate[] = [];
  const centerX = 400;
  const centerY = 275;
  const radii = [
    { radiusX: 215, radiusY: 160, price: 350, suffix: 'L1' },
    { radiusX: 260, radiusY: 195, price: 260, suffix: 'L2' },
    { radiusX: 305, radiusY: 230, price: 180, suffix: 'L3' },
  ];
  const sectionRanges = [
    { section: 'Tribuna Nord', start: 210, end: 330, prefix: 'N' },
    { section: 'Tribuna Est', start: -55, end: 55, prefix: 'E' },
    { section: 'Tribuna Sud', start: 30, end: 150, prefix: 'S' },
    { section: 'Tribuna Vest', start: 125, end: 235, prefix: 'V' },
  ];

  for (const range of sectionRanges) {
    for (const tier of radii) {
      const step = 10;
      let index = 1;

      for (let angle = range.start; angle <= range.end; angle += step) {
        const radians = (angle * Math.PI) / 180;

        seats.push({
          label: `${range.prefix}${tier.suffix}-${index}`,
          x: Math.round(centerX + Math.cos(radians) * tier.radiusX),
          y: Math.round(centerY + Math.sin(radians) * tier.radiusY),
          section: range.section,
          price: tier.price,
        });
        index++;
      }
    }
  }

  return seats;
}

function generateDefaultSeats(): SeatTemplate[] {
  return createCurvedBlock({
    section: 'Standard',
    labelPrefix: 'A',
    rows: 8,
    seatsPerRow: 12,
    startX: 120,
    startY: 90,
    xGap: 42,
    yGap: 42,
    price: 150,
  });
}

export function generateSeatsForLocation(location: string): SeatTemplate[] {
  const venueType = getVenueType(location);

  if (venueType === 'arena-nationala') {
    return generateArenaNationalaSeats();
  }

  if (venueType === 'sala-palatului') {
    return generateSalaPalatuluiSeats();
  }

  return generateDefaultSeats();
}
