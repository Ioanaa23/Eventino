import { Request, Response } from 'express';
import { reservationService } from '../services/reservation.service';
import { paidReservationService } from '../services/paidReservation.service';
import { asyncHandler } from '../utils/asyncHandler';
import logger from '../config/logger';
import type {
  CreateReservationRequest,
  ReservationsListResponse,
  ReservationResponse,
  ReservationMutationResponse,
  ReservationDeleteResponse,
  PaidReservationsListResponse,
  PaidReservationResponse,
  CreatePaidReservationRequest,
  PaidReservationMutationResponse,
  PaidReservationDeleteResponse,
  UpdatePaidReservationRequest,
} from '../types';

// ===================================
// TicketReservation Controllers
// ===================================

/**
 * Create a new ticket reservation
 * POST /api/reservations
 * Auth: Required (user or admin)
 */
export const createReservation = asyncHandler(
  async (
    req: Request<{}, {}, CreateReservationRequest>,
    res: Response<ReservationMutationResponse>
  ) => {
    const { userId, eventId, seatId, ticketTypeId } = req.body;

    logger.info('POST /api/reservations - Creating reservation', {
      userId,
      eventId,
      ticketTypeId,
    });

    // Verify user is reserving for themselves (unless admin)
    if (req.user && req.user.id !== userId && !req.user.roles.includes('ADMIN')) {
      res.status(403).json({
        success: false,
        message: 'You can only create reservations for yourself',
        data: null as any,
      });
      return;
    }

    const reservation = await reservationService.createReservation({
      userId,
      eventId,
      seatId,
      ticketTypeId,
    });

    const publicReservation = reservationService.toPublicReservation(reservation);

    res.status(201).json({
      success: true,
      message: 'Reservation created successfully',
      data: publicReservation,
    });
  }
);

/**
 * Get all reservations for current user
 * GET /api/reservations/my
 * Auth: Required (user or admin)
 */
export const getMyReservations = asyncHandler(
  async (req: Request, res: Response<ReservationsListResponse>) => {
    const userId = req.user!.id;

    logger.info(`GET /api/reservations/my - Fetching reservations for user ${userId}`);

    const reservations = await reservationService.getReservationsByUserId(userId);
    const publicReservations = reservationService.toPublicReservations(reservations);

    res.status(200).json({
      success: true,
      data: publicReservations,
      total: publicReservations.length,
    });
  }
);

/**
 * Get all reservations (admin only)
 * GET /api/reservations
 * Auth: Required (admin only)
 */
export const getAllReservations = asyncHandler(
  async (req: Request, res: Response<ReservationsListResponse>) => {
    logger.info('GET /api/reservations - Fetching all reservations');

    const reservations = await reservationService.getAllReservations();
    const publicReservations = reservationService.toPublicReservations(reservations);

    res.status(200).json({
      success: true,
      data: publicReservations,
      total: publicReservations.length,
    });
  }
);

/**
 * Get reservation by ID
 * GET /api/reservations/:id
 * Auth: Required (owner or admin)
 */
export const getReservationById = asyncHandler(
  async (req: Request, res: Response<ReservationResponse>) => {
    const id = parseInt(req.params.id);

    if (isNaN(id)) {
      res.status(400).json({
        success: false,
        data: null as any,
      });
      return;
    }

    logger.info(`GET /api/reservations/${id} - Fetching reservation`);

    const reservation = await reservationService.getReservationById(id);

    if (!reservation) {
      res.status(404).json({
        success: false,
        data: null as any,
      });
      return;
    }

    // Verify user is owner or admin
    if (
      req.user &&
      req.user.id !== reservation.userId &&
      !req.user.roles.includes('ADMIN')
    ) {
      res.status(403).json({
        success: false,
        data: null as any,
      });
      return;
    }

    const publicReservation = reservationService.toPublicReservation(reservation);

    res.status(200).json({
      success: true,
      data: publicReservation,
    });
  }
);

/**
 * Delete a reservation
 * DELETE /api/reservations/:id
 * Auth: Required (owner or admin)
 */
export const deleteReservation = asyncHandler(
  async (req: Request, res: Response<ReservationDeleteResponse>) => {
    const id = parseInt(req.params.id);

    if (isNaN(id)) {
      res.status(400).json({
        success: false,
        message: 'Invalid reservation ID',
      });
      return;
    }

    logger.info(`DELETE /api/reservations/${id} - Deleting reservation`);

    // Verify reservation exists and user is owner or admin
    const existing = await reservationService.getReservationById(id);

    if (!existing) {
      res.status(404).json({
        success: false,
        message: 'Reservation not found',
      });
      return;
    }

    // Verify user is owner or admin
    if (
      req.user &&
      req.user.id !== existing.userId &&
      !req.user.roles.includes('ADMIN')
    ) {
      res.status(403).json({
        success: false,
        message: 'You can only delete your own reservations',
      });
      return;
    }

    await reservationService.deleteReservation(id);

    res.status(200).json({
      success: true,
      message: 'Reservation deleted successfully',
    });
  }
);

// ===================================
// PaidReservation Controllers
// ===================================

/**
 * Create a new paid reservation
 * POST /api/paid-reservations
 * Auth: Required (user or admin)
 */
export const createPaidReservation = asyncHandler(
  async (
    req: Request<{}, {}, CreatePaidReservationRequest>,
    res: Response<PaidReservationMutationResponse>
  ) => {
    const { userId, eventId, seatId, ticketTypeId, stripeSessionId, amount } =
      req.body;

    logger.info('POST /api/paid-reservations - Creating paid reservation', {
      userId,
      eventId,
      ticketTypeId,
      amount,
    });

    // Verify user is reserving for themselves (unless admin)
    if (req.user && req.user.id !== userId && !req.user.roles.includes('ADMIN')) {
      res.status(403).json({
        success: false,
        message: 'You can only create paid reservations for yourself',
        data: null as any,
      });
      return;
    }

    const paidReservation = await paidReservationService.createPaidReservation({
      userId,
      eventId,
      seatId,
      ticketTypeId,
      stripeSessionId,
      amount,
    });

    const publicPaidReservation =
      paidReservationService.toPublicPaidReservation(paidReservation);

    res.status(201).json({
      success: true,
      message: 'Paid reservation created successfully',
      data: publicPaidReservation,
    });
  }
);

/**
 * Get all paid reservations for current user
 * GET /api/paid-reservations/my
 * Auth: Required (user or admin)
 */
export const getMyPaidReservations = asyncHandler(
  async (req: Request, res: Response<PaidReservationsListResponse>) => {
    const userId = req.user!.id;

    logger.info(
      `GET /api/paid-reservations/my - Fetching paid reservations for user ${userId}`
    );

    const paidReservations =
      await paidReservationService.getPaidReservationsByUserId(userId);
    const publicPaidReservations =
      paidReservationService.toPublicPaidReservations(paidReservations);

    res.status(200).json({
      success: true,
      data: publicPaidReservations,
      total: publicPaidReservations.length,
    });
  }
);

/**
 * Get all paid reservations (admin only)
 * GET /api/paid-reservations
 * Auth: Required (admin only)
 */
export const getAllPaidReservations = asyncHandler(
  async (req: Request, res: Response<PaidReservationsListResponse>) => {
    logger.info('GET /api/paid-reservations - Fetching all paid reservations');

    const paidReservations =
      await paidReservationService.getAllPaidReservations();
    const publicPaidReservations =
      paidReservationService.toPublicPaidReservations(paidReservations);

    res.status(200).json({
      success: true,
      data: publicPaidReservations,
      total: publicPaidReservations.length,
    });
  }
);

/**
 * Get paid reservation by ID
 * GET /api/paid-reservations/:id
 * Auth: Required (owner or admin)
 */
export const getPaidReservationById = asyncHandler(
  async (req: Request, res: Response<PaidReservationResponse>) => {
    const id = parseInt(req.params.id);

    if (isNaN(id)) {
      res.status(400).json({
        success: false,
        data: null as any,
      });
      return;
    }

    logger.info(`GET /api/paid-reservations/${id} - Fetching paid reservation`);

    const paidReservation = await paidReservationService.getPaidReservationById(id);

    if (!paidReservation) {
      res.status(404).json({
        success: false,
        data: null as any,
      });
      return;
    }

    // Verify user is owner or admin
    if (
      req.user &&
      req.user.id !== paidReservation.userId &&
      !req.user.roles.includes('ADMIN')
    ) {
      res.status(403).json({
        success: false,
        data: null as any,
      });
      return;
    }

    const publicPaidReservation =
      paidReservationService.toPublicPaidReservation(paidReservation);

    res.status(200).json({
      success: true,
      data: publicPaidReservation,
    });
  }
);

/**
 * Update a paid reservation (admin only)
 * PUT /api/paid-reservations/:id
 * Auth: Required (admin only)
 */
export const updatePaidReservation = asyncHandler(
  async (
    req: Request,
    res: Response<PaidReservationMutationResponse>
  ) => {
    const id = parseInt(req.params.id);

    if (isNaN(id)) {
      res.status(400).json({
        success: false,
        message: 'Invalid paid reservation ID',
        data: null as any,
      });
      return;
    }

    logger.info(`PUT /api/paid-reservations/${id} - Updating paid reservation`);

    const paidReservation = await paidReservationService.updatePaidReservation(
      id,
      req.body
    );

    const publicPaidReservation =
      paidReservationService.toPublicPaidReservation(paidReservation);

    res.status(200).json({
      success: true,
      message: 'Paid reservation updated successfully',
      data: publicPaidReservation,
    });
  }
);

/**
 * Delete a paid reservation (admin only)
 * DELETE /api/paid-reservations/:id
 * Auth: Required (admin only)
 */
export const deletePaidReservation = asyncHandler(
  async (req: Request, res: Response<PaidReservationDeleteResponse>) => {
    const id = parseInt(req.params.id);

    if (isNaN(id)) {
      res.status(400).json({
        success: false,
        message: 'Invalid paid reservation ID',
      });
      return;
    }

    logger.info(`DELETE /api/paid-reservations/${id} - Deleting paid reservation`);

    await paidReservationService.deletePaidReservation(id);

    res.status(200).json({
      success: true,
      message: 'Paid reservation deleted successfully',
    });
  }
);

