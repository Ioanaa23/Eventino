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
export const updateSeat = asyncHandler(
  async (req: Request, res: Response<SeatMutationResponse>) => {
    const eventId = Number(req.params.eventId);
    const id = Number(req.params.id);
    const data: UpdateSeatRequest = req.body;

    logger.info(`PUT /api/events/${eventId}/seats/${id} - Updating seat`);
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
export const deleteSeat = asyncHandler(
  async (req: Request, res: Response<SeatDeleteResponse>) => {
    const eventId = Number(req.params.eventId);
    const id = Number(req.params.id);

    logger.info(`DELETE /api/events/${eventId}/seats/${id} - Deleting seat`);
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
