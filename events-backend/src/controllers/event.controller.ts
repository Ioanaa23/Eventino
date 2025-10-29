import { Request, Response } from 'express';
import { eventService } from '../services/event.service';
import { asyncHandler } from '../utils/asyncHandler';
import {
  CreateEventRequest,
  UpdateEventRequest,
  EventFilterParams,
  ApiResponse,
  PublicEvent,
  EventsListResponse,
  EventResponse,
  EventMutationResponse,
  EventDeleteResponse,
} from '../types';
import logger from '../config/logger';

/**
 * EventController
 * Handles HTTP requests for event management
 */

/**
 * Get all events with optional filtering and pagination
 * GET /api/events
 * Public endpoint
 */
export const getAllEvents = asyncHandler(
  async (req: Request, res: Response<EventsListResponse>) => {
    logger.info('GET /api/events - Fetching all events');

    const filters: EventFilterParams = {
      category: req.query.category as string,
      location: req.query.location as string,
      dateFrom: req.query.dateFrom as string,
      dateTo: req.query.dateTo as string,
      artist: req.query.artist as string,
      minPrice: req.query.minPrice ? Number(req.query.minPrice) : undefined,
      maxPrice: req.query.maxPrice ? Number(req.query.maxPrice) : undefined,
      hasSeatMap: req.query.hasSeatMap as string,
      limit: req.query.limit ? Number(req.query.limit) : 20,
      offset: req.query.offset ? Number(req.query.offset) : 0,
      sortBy: req.query.sortBy as any,
      sortOrder: req.query.sortOrder as any,
    };

    const result = await eventService.getAllEvents(filters);

    res.status(200).json({
      success: true,
      data: result.events,
      total: result.total,
      limit: result.limit,
      offset: result.offset,
    });
  }
);

/**
 * Get single event by ID
 * GET /api/events/:id
 * Public endpoint
 */
export const getEventById = asyncHandler(
  async (req: Request, res: Response<ApiResponse<PublicEvent>>) => {
    const eventId = parseInt(req.params.id);

    if (isNaN(eventId)) {
      res.status(400).json({
        success: false,
        message: 'Invalid event ID',
      });
      return;
    }

    logger.info('GET /api/events/:id - Fetching event', { eventId });

    const event = await eventService.getEventById(eventId);

    if (!event) {
      res.status(404).json({
        success: false,
        message: 'Event not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: event,
    });
  }
);

/**
 * Create new event
 * POST /api/events
 * Admin only endpoint
 */
export const createEvent = asyncHandler(
  async (req: Request, res: Response<ApiResponse<PublicEvent>>) => {
    logger.info('POST /api/events - Creating new event');

    const eventData: CreateEventRequest = req.body;

    const event = await eventService.createEvent(eventData);

    res.status(201).json({
      success: true,
      message: 'Event created successfully',
      data: event,
    });
  }
);

/**
 * Update event by ID
 * PUT /api/events/:id
 * Admin only endpoint
 */
export const updateEvent = asyncHandler(
  async (req: Request, res: Response<ApiResponse<PublicEvent>>) => {
    const eventId = parseInt(req.params.id);

    if (isNaN(eventId)) {
      res.status(400).json({
        success: false,
        message: 'Invalid event ID',
      });
      return;
    }

    logger.info('PUT /api/events/:id - Updating event', { eventId });

    const updateData: UpdateEventRequest = req.body;

    const event = await eventService.updateEvent(eventId, updateData);

    if (!event) {
      res.status(404).json({
        success: false,
        message: 'Event not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Event updated successfully',
      data: event,
    });
  }
);

/**
 * Delete event by ID
 * DELETE /api/events/:id
 * Admin only endpoint
 */
export const deleteEvent = asyncHandler(
  async (req: Request, res: Response<ApiResponse<null>>) => {
    const eventId = parseInt(req.params.id);

    if (isNaN(eventId)) {
      res.status(400).json({
        success: false,
        message: 'Invalid event ID',
      });
      return;
    }

    logger.info('DELETE /api/events/:id - Deleting event', { eventId });

    const deleted = await eventService.deleteEvent(eventId);

    if (!deleted) {
      res.status(404).json({
        success: false,
        message: 'Event not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Event deleted successfully',
      data: null,
    });
  }
);

/**
 * Filter events with advanced criteria
 * GET /api/events/filter
 * Public endpoint
 * 
 * This is a dedicated filtering endpoint that provides the same
 * functionality as getAllEvents but with a more explicit route
 */
export const filterEvents = asyncHandler(
  async (req: Request, res: Response<EventsListResponse>) => {
    logger.info('GET /api/events/filter - Filtering events');

    const filters: EventFilterParams = {
      category: req.query.category as string,
      location: req.query.location as string,
      dateFrom: req.query.dateFrom as string,
      dateTo: req.query.dateTo as string,
      artist: req.query.artist as string,
      minPrice: req.query.minPrice ? Number(req.query.minPrice) : undefined,
      maxPrice: req.query.maxPrice ? Number(req.query.maxPrice) : undefined,
      hasSeatMap: req.query.hasSeatMap as string,
      limit: req.query.limit ? Number(req.query.limit) : 20,
      offset: req.query.offset ? Number(req.query.offset) : 0,
      sortBy: req.query.sortBy as any,
      sortOrder: req.query.sortOrder as any,
    };

    const result = await eventService.getAllEvents(filters);

    res.status(200).json({
      success: true,
      data: result.events,
      total: result.total,
      limit: result.limit,
      offset: result.offset,
    });
  }
);

/**
 * Get upcoming events
 * GET /api/events/upcoming
 * Public endpoint
 */
export const getUpcomingEvents = asyncHandler(
  async (req: Request, res: Response<ApiResponse<PublicEvent[]>>) => {
    logger.info('GET /api/events/upcoming - Fetching upcoming events');

    const limit = req.query.limit ? Number(req.query.limit) : 20;
    const events = await eventService.getUpcomingEvents(limit);

    res.status(200).json({
      success: true,
      data: events,
    });
  }
);

/**
 * Get events by category
 * GET /api/events/category/:category
 * Public endpoint
 */
export const getEventsByCategory = asyncHandler(
  async (req: Request, res: Response<ApiResponse<PublicEvent[]>>) => {
    const category = req.params.category;

    logger.info('GET /api/events/category/:category - Fetching events by category', {
      category,
    });

    const limit = req.query.limit ? Number(req.query.limit) : 20;
    const events = await eventService.getEventsByCategory(category, limit);

    res.status(200).json({
      success: true,
      data: events,
    });
  }
);

/**
 * Search events by title or artist
 * GET /api/events/search
 * Public endpoint
 */
export const searchEvents = asyncHandler(
  async (req: Request, res: Response<ApiResponse<PublicEvent[]>>) => {
    const query = req.query.q as string;

    if (!query) {
      res.status(400).json({
        success: false,
        message: 'Search query is required',
      });
      return;
    }

    logger.info('GET /api/events/search - Searching events', { query });

    const limit = req.query.limit ? Number(req.query.limit) : 20;
    const events = await eventService.searchEvents(query, limit);

    res.status(200).json({
      success: true,
      data: events,
    });
  }
);







