import { Request, Response } from 'express';
import { ticketTypeService } from '../services/ticketType.service';
import { asyncHandler } from '../utils/asyncHandler';
import {
  CreateTicketTypeRequest,
  UpdateTicketTypeRequest,
  TicketTypesListResponse,
  TicketTypeResponse,
  TicketTypeMutationResponse,
  TicketTypeDeleteResponse,
} from '../types';
import logger from '../config/logger';

/**
 * TicketTypeController
 * Handles HTTP requests for ticket type management
 */

/**
 * Create a new ticket type for an event
 * POST /api/events/:eventId/ticket-types
 * Admin only
 */
export const createTicketType = asyncHandler(
  async (req: Request, res: Response<TicketTypeMutationResponse>) => {
    const eventId = Number(req.params.eventId);
    const data: CreateTicketTypeRequest = req.body;

    logger.info(`POST /api/events/${eventId}/ticket-types - Creating ticket type`);

    const ticketType = await ticketTypeService.createTicketType(eventId, data);
    const publicTicketType = ticketTypeService.toPublicTicketType(ticketType);

    res.status(201).json({
      success: true,
      message: 'Ticket type created successfully',
      data: publicTicketType,
    });
  }
);

/**
 * Get all ticket types for a specific event
 * GET /api/events/:eventId/ticket-types
 * Public endpoint
 */
export const getTicketTypesByEventId = asyncHandler(
  async (req: Request, res: Response<TicketTypesListResponse>) => {
    const eventId = Number(req.params.eventId);

    logger.info(`GET /api/events/${eventId}/ticket-types - Fetching ticket types`);

    const ticketTypes = await ticketTypeService.getTicketTypesByEventId(eventId);
    const publicTicketTypes = ticketTypeService.toPublicTicketTypes(ticketTypes);

    res.status(200).json({
      success: true,
      data: publicTicketTypes,
      total: publicTicketTypes.length,
    });
  }
);

/**
 * Get a specific ticket type by ID
 * GET /api/events/:eventId/ticket-types/:id
 * Public endpoint
 */
export const getTicketTypeById = asyncHandler(
  async (req: Request, res: Response<TicketTypeResponse>) => {
    const eventId = Number(req.params.eventId);
    const id = Number(req.params.id);

    logger.info(`GET /api/events/${eventId}/ticket-types/${id} - Fetching ticket type`);

    const ticketType = await ticketTypeService.getTicketTypeById(id);

    if (!ticketType) {
      res.status(404).json({
        success: false,
        data: undefined as any,
      });
      return;
    }

    // Verify ticket type belongs to the specified event
    if (ticketType.eventId !== eventId) {
      res.status(404).json({
        success: false,
        data: undefined as any,
      });
      return;
    }

    const publicTicketType = ticketTypeService.toPublicTicketType(ticketType);

    res.status(200).json({
      success: true,
      data: publicTicketType,
    });
  }
);

/**
 * Update a ticket type
 * PUT /api/events/:eventId/ticket-types/:id
 * Admin only
 */
export const updateTicketType = asyncHandler(
  async (req: Request, res: Response<TicketTypeMutationResponse>) => {
    const eventId = Number(req.params.eventId);
    const id = Number(req.params.id);
    const data: UpdateTicketTypeRequest = req.body;

    logger.info(`PUT /api/events/${eventId}/ticket-types/${id} - Updating ticket type`);

    // Verify ticket type exists and belongs to the event
    const existing = await ticketTypeService.getTicketTypeById(id);
    if (!existing || existing.eventId !== eventId) {
      res.status(404).json({
        success: false,
        message: 'Ticket type not found',
        data: undefined as any,
      });
      return;
    }

    const ticketType = await ticketTypeService.updateTicketType(id, data);
    const publicTicketType = ticketTypeService.toPublicTicketType(ticketType);

    res.status(200).json({
      success: true,
      message: 'Ticket type updated successfully',
      data: publicTicketType,
    });
  }
);

/**
 * Delete a ticket type
 * DELETE /api/events/:eventId/ticket-types/:id
 * Admin only
 */
export const deleteTicketType = asyncHandler(
  async (req: Request, res: Response<TicketTypeDeleteResponse>) => {
    const eventId = Number(req.params.eventId);
    const id = Number(req.params.id);

    logger.info(`DELETE /api/events/${eventId}/ticket-types/${id} - Deleting ticket type`);

    // Verify ticket type exists and belongs to the event
    const existing = await ticketTypeService.getTicketTypeById(id);
    if (!existing || existing.eventId !== eventId) {
      res.status(404).json({
        success: false,
        message: 'Ticket type not found',
      });
      return;
    }

    await ticketTypeService.deleteTicketType(id);

    res.status(200).json({
      success: true,
      message: 'Ticket type deleted successfully',
    });
  }
);




