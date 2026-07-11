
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
import { Role as PrismaRole } from '@prisma/client';
export { Role } from '@prisma/client';
export interface User {
  id: number;
  email: string;
  password: string;
  roles: PrismaRole[];
  createdAt: Date;
  updatedAt: Date;
}
export interface PublicUser {
  id: number;
  email: string;
  roles: PrismaRole[];
  createdAt: Date;
  updatedAt: Date;
}
export interface CustomUserDetails {
  id: number;      
  userId: number;  
  email: string;
  roles: PrismaRole[];
}
export interface JwtPayload extends CustomUserDetails {
  iat?: number;  
  exp?: number;  
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface RegisterRequest {
  email: string;
  password: string;
  confirmPassword?: string;
}
export interface AuthResponse {
  success: boolean;
  message?: string;
  data?: {
    user: PublicUser;
    token: string;
  };
}
export interface UserIdResponse {
  success: boolean;
  userId: number;
}
export interface Event {
  id: number;
  title: string;
  artist: string;
  category: string;
  date: Date;
  location: string;
  startTime: string; 
  organizer: string;
  guests: string | null;
  description: string;
  imageUrl: string | null;
  hasSeatMap: boolean;
  loyaltyPoints: number;
  createdAt: Date;
  updatedAt: Date;
}
export interface EventWithRelations extends Event {
  ticketTypes: TicketType[];
  seats?: Seat[];
}
export interface PublicEvent {
  id: number;
  title: string;
  artist: string;
  category: string;
  date: string; 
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
export interface TicketType {
  id: number;
  eventId: number;
  name: string;
  price: number;
  availableQuantity: number;
  createdAt: Date;
  updatedAt: Date;
}
export interface PublicTicketType {
  id: number;
  name: string;
  price: number;
  availableQuantity: number;
}
export interface Seat {
  id: number;
  eventId: number;
  label: string; 
  x: number; 
  y: number; 
  isReserved: boolean;
  price: number | null;
  section: string | null; 
  createdAt: Date;
  updatedAt: Date;
}
export interface PublicSeat {
  id: number;
  label: string;
  x: number;
  y: number;
  isReserved: boolean;
  price: number | null;
  section: string | null;
}
export interface CreateEventRequest {
  title: string;
  artist: string;
  category: string;
  date: string; 
  location: string;
  startTime: string; 
  organizer: string;
  guests?: string;
  description: string;
  imageUrl?: string;
  hasSeatMap?: boolean;
  loyaltyPoints?: number;
  ticketTypes?: CreateTicketTypeRequest[];
}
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
export interface CreateTicketTypeRequest {
  name: string;
  price: number;
  availableQuantity: number;
}
export interface UpdateTicketTypeRequest {
  name?: string;
  price?: number;
  availableQuantity?: number;
}
export interface CreateSeatRequest {
  label: string;
  x: number;
  y: number;
  price?: number;
  section?: string;
}
export interface UpdateSeatRequest {
  label?: string;
  x?: number;
  y?: number;
  price?: number;
  section?: string;
  isReserved?: boolean;
}
export interface BulkSeatsCreateRequest {
  seats: CreateSeatRequest[];
}
export interface EventFilterParams {
  category?: string;
  location?: string;
  dateFrom?: string; 
  dateTo?: string; 
  artist?: string;
  minPrice?: number;
  maxPrice?: number;
  hasSeatMap?: boolean | string; 
  limit?: number;
  offset?: number;
  sortBy?: 'date' | 'title' | 'loyaltyPoints' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}
export interface EventsListResponse {
  success: boolean;
  data: PublicEvent[];
  total: number;
  limit: number;
  offset: number;
}
export interface EventResponse {
  success: boolean;
  data: PublicEvent;
}
export interface EventMutationResponse {
  success: boolean;
  message: string;
  data: PublicEvent;
}
export interface EventDeleteResponse {
  success: boolean;
  message: string;
}
export interface TicketTypesListResponse {
  success: boolean;
  data: PublicTicketType[];
  total: number;
}
export interface TicketTypeResponse {
  success: boolean;
  data: PublicTicketType;
}
export interface TicketTypeMutationResponse {
  success: boolean;
  message: string;
  data: PublicTicketType;
}
export interface TicketTypeDeleteResponse {
  success: boolean;
  message: string;
}
export interface SeatsListResponse {
  success: boolean;
  data: PublicSeat[];
  total: number;
}
export interface SeatResponse {
  success: boolean;
  data: PublicSeat;
}
export interface SeatMutationResponse {
  success: boolean;
  message: string;
  data: PublicSeat;
}
export interface BulkSeatsMutationResponse {
  success: boolean;
  message: string;
  data: PublicSeat[];
  created: number;
}
export interface SeatDeleteResponse {
  success: boolean;
  message: string;
}
export interface AvailableSeatsResponse {
  success: boolean;
  data: PublicSeat[];
  total: number;
  available: number;
  reserved: number;
}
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
export interface TicketReservationWithRelations extends TicketReservation {
  user?: PublicUser;
  event?: PublicEvent;
  seat?: PublicSeat;
  ticketType?: PublicTicketType;
}
export interface PublicTicketReservation {
  id: number;
  userId: number;
  eventId: number;
  seatId: number | null;
  ticketTypeId: number;
  loyaltyPointsGranted: number;
  createdAt: string;
  updatedAt: string;
  
  eventTitle?: string;
  seatLabel?: string;
  ticketTypeName?: string;
}
export interface CreateReservationRequest {
  userId: number;
  eventId: number;
  seatId?: number | null;
  ticketTypeId?: number | null;
}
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
export interface PaidReservationWithRelations extends PaidReservation {
  user?: PublicUser;
  event?: PublicEvent;
  seat?: PublicSeat;
  ticketType?: PublicTicketType;
}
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
  
  eventTitle?: string;
  seatLabel?: string;
  ticketTypeName?: string;
}
export interface CreatePaidReservationRequest {
  userId: number;
  eventId: number;
  seatId?: number | null;
  ticketTypeId: number;
  stripeSessionId?: string;
  amount: number;
  skipInventoryUpdate?: boolean;
}
export interface UpdatePaidReservationRequest {
  isPaid?: boolean;
  stripeSessionId?: string;
  amount?: number;
  loyaltyPointsGranted?: number;
}
export interface ReservationsListResponse {
  success: boolean;
  data: PublicTicketReservation[];
  total: number;
}
export interface ReservationResponse {
  success: boolean;
  data: PublicTicketReservation;
}
export interface ReservationMutationResponse {
  success: boolean;
  message: string;
  data: PublicTicketReservation;
}
export interface ReservationDeleteResponse {
  success: boolean;
  message: string;
}
export interface PaidReservationsListResponse {
  success: boolean;
  data: PublicPaidReservation[];
  total: number;
}
export interface PaidReservationResponse {
  success: boolean;
  data: PublicPaidReservation;
}
export interface PaidReservationMutationResponse {
  success: boolean;
  message: string;
  data: PublicPaidReservation;
}
export interface PaidReservationDeleteResponse {
  success: boolean;
  message: string;
}
