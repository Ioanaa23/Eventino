// Common types and interfaces

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface FilterParams {
  category?: string;
  location?: string;
  dateFrom?: Date;
  dateTo?: Date;
  search?: string;
}

// ===================================
// Authentication & User Types
// ===================================

/**
 * Role enum - imported from Prisma
 * Export it first so it's available for the interfaces below
 */
import { Role as PrismaRole } from '@prisma/client';
export { Role } from '@prisma/client';

/**
 * User interface matching database model
 */
export interface User {
  id: number;
  email: string;
  password: string;
  roles: PrismaRole[];
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Public user data (without sensitive information)
 */
export interface PublicUser {
  id: number;
  email: string;
  roles: PrismaRole[];
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Custom user details for JWT payload
 * Contains minimal information needed for authentication
 */
export interface CustomUserDetails {
  id: number;      // User ID (alias for userId for convenience)
  userId: number;  // User ID (for backwards compatibility)
  email: string;
  roles: PrismaRole[];
}

/**
 * JWT payload interface
 */
export interface JwtPayload extends CustomUserDetails {
  iat?: number;  // issued at
  exp?: number;  // expiration time
}

/**
 * Login request body
 */
export interface LoginRequest {
  email: string;
  password: string;
}

/**
 * Register request body
 */
export interface RegisterRequest {
  email: string;
  password: string;
  confirmPassword?: string;
}

/**
 * Login/Register response
 */
export interface AuthResponse {
  success: boolean;
  message?: string;
  data?: {
    user: PublicUser;
    token: string;
  };
}

/**
 * User ID response
 */
export interface UserIdResponse {
  success: boolean;
  userId: number;
}

// ===================================
// Event Management Types
// ===================================

/**
 * Event interface matching database model
 * Represents a live event (concert, show, etc.)
 */
export interface Event {
  id: number;
  title: string;
  artist: string;
  category: string;
  date: Date;
  location: string;
  startTime: string; // Stored as string (e.g., "20:00")
  organizer: string;
  guests: string | null;
  description: string;
  imageUrl: string | null;
  hasSeatMap: boolean;
  loyaltyPoints: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Event with relations included
 */
export interface EventWithRelations extends Event {
  ticketTypes: TicketType[];
  seats?: Seat[];
}

/**
 * Public event data for API responses
 */
export interface PublicEvent {
  id: number;
  title: string;
  artist: string;
  category: string;
  date: string; // ISO string for JSON
  location: string;
  startTime: string;
  organizer: string;
  guests: string | null;
  description: string;
  imageUrl: string | null;
  hasSeatMap: boolean;
  loyaltyPoints: number;
  createdAt: string;
  updatedAt: string;
  ticketTypes?: PublicTicketType[];
  availableSeats?: number;
}

/**
 * TicketType interface matching database model
 * Represents different ticket categories for an event
 */
export interface TicketType {
  id: number;
  eventId: number;
  name: string;
  price: number;
  availableQuantity: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Public ticket type data
 */
export interface PublicTicketType {
  id: number;
  name: string;
  price: number;
  availableQuantity: number;
}

/**
 * Seat interface matching database model
 * Represents individual seats for events with seat maps
 */
export interface Seat {
  id: number;
  eventId: number;
  label: string; // e.g., "A15", "B23"
  x: number; // X coordinate on map
  y: number; // Y coordinate on map
  isReserved: boolean;
  price: number | null;
  section: string | null; // e.g., "VIP", "Standard"
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Public seat data
 */
export interface PublicSeat {
  id: number;
  label: string;
  x: number;
  y: number;
  isReserved: boolean;
  price: number | null;
  section: string | null;
}

// ===================================
// Event API Request Types
// ===================================

/**
 * Create event request body
 */
export interface CreateEventRequest {
  title: string;
  artist: string;
  category: string;
  date: string; // ISO date string
  location: string;
  startTime: string; // "HH:MM" format
  organizer: string;
  guests?: string;
  description: string;
  imageUrl?: string;
  hasSeatMap?: boolean;
  loyaltyPoints?: number;
  ticketTypes?: CreateTicketTypeRequest[];
}

/**
 * Update event request body
 */
export interface UpdateEventRequest {
  title?: string;
  artist?: string;
  category?: string;
  date?: string;
  location?: string;
  startTime?: string;
  organizer?: string;
  guests?: string;
  description?: string;
  imageUrl?: string;
  hasSeatMap?: boolean;
  loyaltyPoints?: number;
}

/**
 * Create ticket type request
 */
export interface CreateTicketTypeRequest {
  name: string;
  price: number;
  availableQuantity: number;
}

/**
 * Update ticket type request
 */
export interface UpdateTicketTypeRequest {
  name?: string;
  price?: number;
  availableQuantity?: number;
}

/**
 * Create seat request
 */
export interface CreateSeatRequest {
  label: string;
  x: number;
  y: number;
  price?: number;
  section?: string;
}

/**
 * Update seat request
 */
export interface UpdateSeatRequest {
  label?: string;
  x?: number;
  y?: number;
  price?: number;
  section?: string;
  isReserved?: boolean;
}

/**
 * Bulk create seats request
 * For creating multiple seats at once
 */
export interface BulkSeatsCreateRequest {
  seats: CreateSeatRequest[];
}

/**
 * Event filter parameters
 * Note: hasSeatMap can be string ('true'/'false') when coming from query params
 * or boolean when used internally
 */
export interface EventFilterParams {
  category?: string;
  location?: string;
  dateFrom?: string; // ISO date
  dateTo?: string; // ISO date
  artist?: string;
  minPrice?: number;
  maxPrice?: number;
  hasSeatMap?: boolean | string; // string from query params, boolean internally
  limit?: number;
  offset?: number;
  sortBy?: 'date' | 'title' | 'loyaltyPoints' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

// ===================================
// Event API Response Types
// ===================================

/**
 * Get all events response
 */
export interface EventsListResponse {
  success: boolean;
  data: PublicEvent[];
  total: number;
  limit: number;
  offset: number;
}

/**
 * Get single event response
 */
export interface EventResponse {
  success: boolean;
  data: PublicEvent;
}

/**
 * Create/Update event response
 */
export interface EventMutationResponse {
  success: boolean;
  message: string;
  data: PublicEvent;
}

/**
 * Delete event response
 */
export interface EventDeleteResponse {
  success: boolean;
  message: string;
}

// ===================================
// Ticket Type API Response Types
// ===================================

/**
 * Get all ticket types for an event response
 */
export interface TicketTypesListResponse {
  success: boolean;
  data: PublicTicketType[];
  total: number;
}

/**
 * Get single ticket type response
 */
export interface TicketTypeResponse {
  success: boolean;
  data: PublicTicketType;
}

/**
 * Create/Update ticket type response
 */
export interface TicketTypeMutationResponse {
  success: boolean;
  message: string;
  data: PublicTicketType;
}

/**
 * Delete ticket type response
 */
export interface TicketTypeDeleteResponse {
  success: boolean;
  message: string;
}

// ===================================
// Seat API Response Types
// ===================================

/**
 * Get all seats for an event response
 */
export interface SeatsListResponse {
  success: boolean;
  data: PublicSeat[];
  total: number;
}

/**
 * Get single seat response
 */
export interface SeatResponse {
  success: boolean;
  data: PublicSeat;
}

/**
 * Create/Update seat response
 */
export interface SeatMutationResponse {
  success: boolean;
  message: string;
  data: PublicSeat;
}

/**
 * Bulk create seats response
 */
export interface BulkSeatsMutationResponse {
  success: boolean;
  message: string;
  data: PublicSeat[];
  created: number;
}

/**
 * Delete seat response
 */
export interface SeatDeleteResponse {
  success: boolean;
  message: string;
}

/**
 * Get available seats response
 */
export interface AvailableSeatsResponse {
  success: boolean;
  data: PublicSeat[];
  total: number;
  available: number;
  reserved: number;
}

// ===================================
// Reservation Types (TicketReservation)
// ===================================

/**
 * TicketReservation interface matching database model
 * Represents temporary/unpaid reservations
 */
export interface TicketReservation {
  id: number;
  userId: number;
  eventId: number;
  seatId: number | null;
  ticketTypeId: number;
  loyaltyPointsGranted: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * TicketReservation with relations included
 */
export interface TicketReservationWithRelations extends TicketReservation {
  user?: PublicUser;
  event?: PublicEvent;
  seat?: PublicSeat;
  ticketType?: PublicTicketType;
}

/**
 * Public ticket reservation data
 */
export interface PublicTicketReservation {
  id: number;
  userId: number;
  eventId: number;
  seatId: number | null;
  ticketTypeId: number;
  loyaltyPointsGranted: number;
  createdAt: string;
  updatedAt: string;
  // Optional relations
  eventTitle?: string;
  seatLabel?: string;
  ticketTypeName?: string;
}

/**
 * Create ticket reservation request
 */
export interface CreateReservationRequest {
  userId: number;
  eventId: number;
  seatId?: number | null;
  ticketTypeId: number;
}

// ===================================
// Paid Reservation Types
// ===================================

/**
 * PaidReservation interface matching database model
 * Represents paid/completed reservations with Stripe integration
 */
export interface PaidReservation {
  id: number;
  userId: number;
  eventId: number;
  seatId: number | null;
  ticketTypeId: number | null;
  stripeSessionId: string | null;
  amount: number | null;
  loyaltyPointsGranted: number;
  isPaid: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * PaidReservation with relations included
 */
export interface PaidReservationWithRelations extends PaidReservation {
  user?: PublicUser;
  event?: PublicEvent;
  seat?: PublicSeat;
  ticketType?: PublicTicketType;
}

/**
 * Public paid reservation data
 */
export interface PublicPaidReservation {
  id: number;
  userId: number;
  eventId: number;
  seatId: number | null;
  ticketTypeId: number | null;
  amount: number | null;
  loyaltyPointsGranted: number;
  isPaid: boolean;
  createdAt: string;
  updatedAt: string;
  // Optional relations
  eventTitle?: string;
  seatLabel?: string;
  ticketTypeName?: string;
}

/**
 * Create paid reservation request
 */
export interface CreatePaidReservationRequest {
  userId: number;
  eventId: number;
  seatId?: number | null;
  ticketTypeId: number;
  stripeSessionId?: string;
  amount: number;
}

/**
 * Update paid reservation request
 */
export interface UpdatePaidReservationRequest {
  isPaid?: boolean;
  stripeSessionId?: string;
  amount?: number;
  loyaltyPointsGranted?: number;
}

// ===================================
// Reservation API Response Types
// ===================================

/**
 * Get all reservations response
 */
export interface ReservationsListResponse {
  success: boolean;
  data: PublicTicketReservation[];
  total: number;
}

/**
 * Get single reservation response
 */
export interface ReservationResponse {
  success: boolean;
  data: PublicTicketReservation;
}

/**
 * Create/Update reservation response
 */
export interface ReservationMutationResponse {
  success: boolean;
  message: string;
  data: PublicTicketReservation;
}

/**
 * Delete reservation response
 */
export interface ReservationDeleteResponse {
  success: boolean;
  message: string;
}

// ===================================
// Paid Reservation API Response Types
// ===================================

/**
 * Get all paid reservations response
 */
export interface PaidReservationsListResponse {
  success: boolean;
  data: PublicPaidReservation[];
  total: number;
}

/**
 * Get single paid reservation response
 */
export interface PaidReservationResponse {
  success: boolean;
  data: PublicPaidReservation;
}

/**
 * Create/Update paid reservation response
 */
export interface PaidReservationMutationResponse {
  success: boolean;
  message: string;
  data: PublicPaidReservation;
}

/**
 * Delete paid reservation response
 */
export interface PaidReservationDeleteResponse {
  success: boolean;
  message: string;
}


