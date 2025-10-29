import { Request, Response } from 'express';
import { seatService } from '../services/seat.service';
import { asyncHandler } from '../utils/asyncHandler';
import {
  CreateSeatRequest,
  UpdateSeatRequest,
  BulkSeatsCreateRequest,
  SeatsListResponse,
  SeatResponse,
  SeatMutationResponse,
  BulkSeatsMutationResponse,
  SeatDeleteResponse,
  AvailableSeatsResponse,
} from '../types';
import logger from '../config/logger';

/**
 * SeatController
 * Handles HTTP requests for seat management
 */

/**
 * Create a new seat for an event
 * POST /api/events/:eventId/seats
 * Admin only
 */
export const createSeat = asyncHandler(
  async (req: Request, res: Response<SeatMutationResponse>) => {
    const eventId = Number(req.params.eventId);
    const data: CreateSeatRequest = req.body;

    logger.info(`POST /api/events/${eventId}/seats - Creating seat`);

    const seat = await seatService.createSeat(eventId, data);
    const publicSeat = seatService.toPublicSeat(seat);

    res.status(201).json({
      success: true,
      message: 'Seat created successfully',
      data: publicSeat,
    });
  }
);

/**
 * Create multiple seats at once (bulk create)
 * POST /api/events/:eventId/seats/bulk
 * Admin only
 */
export const createSeats = asyncHandler(
  async (req: Request, res: Response<BulkSeatsMutationResponse>) => {
    const eventId = Number(req.params.eventId);
    const { seats }: BulkSeatsCreateRequest = req.body;

    logger.info(`POST /api/events/${eventId}/seats/bulk - Creating ${seats.length} seats`);

    const createdSeats = await seatService.createSeats(eventId, seats);
    const publicSeats = seatService.toPublicSeats(createdSeats);

    res.status(201).json({
      success: true,
      message: `${publicSeats.length} seats created successfully`,
      data: publicSeats,
      created: publicSeats.length,
    });
  }
);

/**
 * Get all seats for a specific event
 * GET /api/events/:eventId/seats
 * Public endpoint
 */
export const getSeatsByEventId = asyncHandler(
  async (req: Request, res: Response<SeatsListResponse>) => {
    const eventId = Number(req.params.eventId);

    logger.info(`GET /api/events/${eventId}/seats - Fetching seats`);

    const seats = await seatService.getSeatsByEventId(eventId);
    const publicSeats = seatService.toPublicSeats(seats);

    res.status(200).json({
      success: true,
      data: publicSeats,
      total: publicSeats.length,
    });
  }
);

/**
 * Get available seats for a specific event
 * GET /api/events/:eventId/seats/available
 * Public endpoint
 */
export const getAvailableSeats = asyncHandler(
  async (req: Request, res: Response<AvailableSeatsResponse>) => {
    const eventId = Number(req.params.eventId);

    logger.info(`GET /api/events/${eventId}/seats/available - Fetching available seats`);

    const availableSeats = await seatService.getAvailableSeatsByEventId(eventId);
    const stats = await seatService.getSeatStats(eventId);
    const publicSeats = seatService.toPublicSeats(availableSeats);

    res.status(200).json({
      success: true,
      data: publicSeats,
      total: stats.total,
      available: stats.available,
      reserved: stats.reserved,
    });
  }
);

/**
 * Get a specific seat by ID
 * GET /api/events/:eventId/seats/:id
 * Public endpoint
 */
export const getSeatById = asyncHandler(
  async (req: Request, res: Response<SeatResponse>) => {
    const eventId = Number(req.params.eventId);
    const id = Number(req.params.id);

    logger.info(`GET /api/events/${eventId}/seats/${id} - Fetching seat`);

    const seat = await seatService.getSeatById(id);

    if (!seat) {
      res.status(404).json({
        success: false,
        data: undefined as any,
      });
      return;
    }

    // Verify seat belongs to the specified event
    if (seat.eventId !== eventId) {
      res.status(404).json({
        success: false,
        data: undefined as any,
      });
      return;
    }

    const publicSeat = seatService.toPublicSeat(seat);

    res.status(200).json({
      success: true,
      data: publicSeat,
    });
  }
);

/**
 * Update a seat
 * PUT /api/events/:eventId/seats/:id
 * Admin only
 */
export const updateSeat = asyncHandler(
  async (req: Request, res: Response<SeatMutationResponse>) => {
    const eventId = Number(req.params.eventId);
    const id = Number(req.params.id);
    const data: UpdateSeatRequest = req.body;

    logger.info(`PUT /api/events/${eventId}/seats/${id} - Updating seat`);

    // Verify seat exists and belongs to the event
    const existing = await seatService.getSeatById(id);
    if (!existing || existing.eventId !== eventId) {
      res.status(404).json({
        success: false,
        message: 'Seat not found',
        data: undefined as any,
      });
      return;
    }

    const seat = await seatService.updateSeat(id, data);
    const publicSeat = seatService.toPublicSeat(seat);

    res.status(200).json({
      success: true,
      message: 'Seat updated successfully',
      data: publicSeat,
    });
  }
);

/**
 * Delete a seat
 * DELETE /api/events/:eventId/seats/:id
 * Admin only
 */
export const deleteSeat = asyncHandler(
  async (req: Request, res: Response<SeatDeleteResponse>) => {
    const eventId = Number(req.params.eventId);
    const id = Number(req.params.id);

    logger.info(`DELETE /api/events/${eventId}/seats/${id} - Deleting seat`);

    // Verify seat exists and belongs to the event
    const existing = await seatService.getSeatById(id);
    if (!existing || existing.eventId !== eventId) {
      res.status(404).json({
        success: false,
        message: 'Seat not found',
      });
      return;
    }

    await seatService.deleteSeat(id);

    res.status(200).json({
      success: true,
      message: 'Seat deleted successfully',
    });
  }
);

/**
 * Delete all seats for an event
 * DELETE /api/events/:eventId/seats
 * Admin only
 */
export const deleteAllSeats = asyncHandler(
  async (req: Request, res: Response<SeatDeleteResponse>) => {
    const eventId = Number(req.params.eventId);

    logger.info(`DELETE /api/events/${eventId}/seats - Deleting all seats`);

    const deletedCount = await seatService.deleteAllSeatsForEvent(eventId);

    res.status(200).json({
      success: true,
      message: `${deletedCount} seats deleted successfully`,
    });
  }
);




