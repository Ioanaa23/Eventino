import { Prisma } from '@prisma/client';

/**
 * Pagination helper
 */
export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface PaginationResult {
  skip: number;
  take: number;
}

export const getPagination = (params: PaginationParams): PaginationResult => {
  const page = Math.max(1, params.page || 1);
  // If limit is provided and is 0 or negative, set to 1; if not provided, default to 10
  const limit = params.limit !== undefined 
    ? Math.min(100, Math.max(1, params.limit))
    : 10;
  
  return {
    skip: (page - 1) * limit,
    take: limit,
  };
};

/**
 * Calculate pagination metadata
 */
export interface PaginationMeta {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export const getPaginationMeta = (
  totalItems: number,
  page: number,
  limit: number
): PaginationMeta => {
  const totalPages = Math.ceil(totalItems / limit);
  
  return {
    currentPage: page,
    totalPages,
    totalItems,
    itemsPerPage: limit,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };
};

/**
 * Optimized select fields for common queries
 */
export const selectFields = {
  // User fields (without password)
  publicUser: {
    id: true,
    email: true,
    roles: true,
    createdAt: true,
    updatedAt: true,
  } as Prisma.UserSelect,

  // Event fields (summary)
  eventSummary: {
    id: true,
    title: true,
    artist: true,
    category: true,
    date: true,
    location: true,
    imageUrl: true,
    loyaltyPoints: true,
  } as Prisma.EventSelect,

  // Event fields (detailed)
  eventDetailed: {
    id: true,
    title: true,
    artist: true,
    category: true,
    date: true,
    location: true,
    startTime: true,
    organizer: true,
    guests: true,
    description: true,
    imageUrl: true,
    hasSeatMap: true,
    loyaltyPoints: true,
    createdAt: true,
    updatedAt: true,
  } as Prisma.EventSelect,

  // Ticket type fields
  ticketType: {
    id: true,
    eventId: true,
    name: true,
    price: true,
    quantity: true,
    availableQuantity: true,
  } as Prisma.TicketTypeSelect,

  // Seat fields
  seat: {
    id: true,
    eventId: true,
    label: true,
    section: true,
    isReserved: true,
    x: true,
    y: true,
    price: true,
  } as Prisma.SeatSelect,

  // Reservation fields
  reservation: {
    id: true,
    userId: true,
    eventId: true,
    seatId: true,
    ticketTypeId: true,
    loyaltyPointsGranted: true,
    createdAt: true,
  } as Prisma.TicketReservationSelect,

  // Paid reservation fields
  paidReservation: {
    id: true,
    userId: true,
    eventId: true,
    seatId: true,
    ticketTypeId: true,
    stripeSessionId: true,
    amount: true,
    loyaltyPointsGranted: true,
    isPaid: true,
    createdAt: true,
  } as Prisma.PaidReservationSelect,
};

/**
 * Common include patterns for relations
 */
export const includePatterns = {
  // Event with ticket types
  eventWithTicketTypes: {
    ticketTypes: {
      select: selectFields.ticketType,
    },
  } as Prisma.EventInclude,

  // Event with seats
  eventWithSeats: {
    seats: {
      select: selectFields.seat,
    },
  } as Prisma.EventInclude,

  // Event with both ticket types and seats
  eventWithAll: {
    ticketTypes: {
      select: selectFields.ticketType,
    },
    seats: {
      select: selectFields.seat,
    },
  } as Prisma.EventInclude,

  // Reservation with relations
  reservationWithRelations: {
    event: {
      select: selectFields.eventSummary,
    },
    seat: {
      select: selectFields.seat,
    },
    ticketType: {
      select: selectFields.ticketType,
    },
  } as Prisma.TicketReservationInclude,

  // Paid reservation with relations
  paidReservationWithRelations: {
    event: {
      select: selectFields.eventSummary,
    },
    seat: {
      select: selectFields.seat,
    },
    ticketType: {
      select: selectFields.ticketType,
    },
  } as Prisma.PaidReservationInclude,
};

/**
 * Batch operation helper
 */
export const batchProcess = async <T, R>(
  items: T[],
  batchSize: number,
  processor: (batch: T[]) => Promise<R[]>
): Promise<R[]> => {
  const results: R[] = [];
  
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const batchResults = await processor(batch);
    results.push(...batchResults);
  }
  
  return results;
};

/**
 * Sort order helper
 */
export type SortOrder = 'asc' | 'desc';

export interface SortParams {
  field: string;
  order: SortOrder;
}

export const getSortOrder = (sortBy?: string, sortOrder?: string): Prisma.SortOrder => {
  return sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc';
};

/**
 * Date range filter helper
 */
export interface DateRangeParams {
  startDate?: string | Date;
  endDate?: string | Date;
}

export const getDateRangeFilter = (params: DateRangeParams) => {
  const filter: { gte?: Date; lte?: Date } = {};

  if (params.startDate) {
    filter.gte = new Date(params.startDate);
  }

  if (params.endDate) {
    filter.lte = new Date(params.endDate);
  }

  return Object.keys(filter).length > 0 ? filter : undefined;
};

/**
 * Search filter helper (case-insensitive)
 */
export const getSearchFilter = (
  searchTerm: string | undefined,
  fields: string[]
): Prisma.StringFilter[] | undefined => {
  if (!searchTerm) return undefined;

  return fields.map(() => ({
    contains: searchTerm,
    mode: 'insensitive' as Prisma.QueryMode,
  }));
};

/**
 * Performance optimization tips
 */
export const optimizationTips = {
  // Use select to fetch only needed fields
  useSelect: 'Always use select to fetch only required fields instead of fetching entire objects',
  
  // Use pagination for large datasets
  usePagination: 'Implement pagination (skip/take) for queries returning many records',
  
  // Use indexes
  useIndexes: 'Add database indexes on frequently queried fields (e.g., eventId, userId)',
  
  // Batch operations
  batchOperations: 'Use batch operations (createMany, updateMany) instead of loops',
  
  // Avoid N+1 queries
  avoidN1: 'Use include/select to fetch relations in a single query instead of multiple queries',
  
  // Use transactions
  useTransactions: 'Wrap related operations in transactions for consistency and better performance',
  
  // Connection pooling
  connectionPooling: 'Configure connection pooling in Prisma for optimal database connections',
};

export default {
  getPagination,
  getPaginationMeta,
  selectFields,
  includePatterns,
  batchProcess,
  getSortOrder,
  getDateRangeFilter,
  getSearchFilter,
  optimizationTips,
};

