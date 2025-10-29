import { Response } from 'express';
import { ApiResponse, PaginatedResponse } from '../types';

// Success response helper
export const successResponse = <T>(
  res: Response,
  data: T,
  message = 'Success',
  statusCode = 200
): Response => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  } as ApiResponse<T>);
};

// Error response helper
export const errorResponse = (
  res: Response,
  message = 'Error occurred',
  statusCode = 500
): Response => {
  return res.status(statusCode).json({
    success: false,
    message,
  } as ApiResponse);
};

// Paginated response helper
export const paginatedResponse = <T>(
  res: Response,
  data: T[],
  page: number,
  limit: number,
  total: number,
  statusCode = 200
): Response => {
  return res.status(statusCode).json({
    success: true,
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  } as PaginatedResponse<T>);
};





