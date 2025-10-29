import Joi from 'joi';

// Common validation schemas

export const idParamSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

export const emailSchema = Joi.string().email().required();

export const passwordSchema = Joi.string()
  .min(6)
  .max(128)
  .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
  .required()
  .messages({
    'string.pattern.base':
      'Password must contain at least one uppercase letter, one lowercase letter, and one number',
    'string.min': 'Password must be at least 6 characters long',
  });

export const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  sortBy: Joi.string().optional(),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
});

export const dateRangeSchema = Joi.object({
  dateFrom: Joi.date().iso().optional(),
  dateTo: Joi.date().iso().min(Joi.ref('dateFrom')).optional(),
});

// ===================================
// Authentication Validation Schemas
// ===================================

/**
 * Login validation schema
 * Validates email and password for user login
 */
export const loginSchema = Joi.object({
  email: Joi.string()
    .email({ minDomainSegments: 2, tlds: { allow: false } })
    .lowercase()
    .trim()
    .required()
    .messages({
      'string.email': 'Please provide a valid email address',
      'any.required': 'Email is required',
      'string.empty': 'Email cannot be empty',
    }),
  password: Joi.string()
    .min(6)
    .max(128)
    .required()
    .messages({
      'string.min': 'Password must be at least 6 characters long',
      'any.required': 'Password is required',
      'string.empty': 'Password cannot be empty',
    }),
});

/**
 * Register validation schema
 * Validates email, password, and password confirmation for new user registration
 */
export const registerSchema = Joi.object({
  email: Joi.string()
    .email({ minDomainSegments: 2, tlds: { allow: false } })
    .lowercase()
    .trim()
    .required()
    .messages({
      'string.email': 'Please provide a valid email address',
      'any.required': 'Email is required',
      'string.empty': 'Email cannot be empty',
    }),
  password: Joi.string()
    .min(6)
    .max(128)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .required()
    .messages({
      'string.pattern.base':
        'Password must contain at least one uppercase letter, one lowercase letter, and one number',
      'string.min': 'Password must be at least 6 characters long',
      'string.max': 'Password cannot exceed 128 characters',
      'any.required': 'Password is required',
      'string.empty': 'Password cannot be empty',
    }),
  confirmPassword: Joi.string()
    .valid(Joi.ref('password'))
    .when('password', {
      is: Joi.exist(),
      then: Joi.required(),
    })
    .messages({
      'any.only': 'Passwords do not match',
      'any.required': 'Password confirmation is required',
    }),
});

/**
 * Email update validation schema
 */
export const updateEmailSchema = Joi.object({
  email: Joi.string()
    .email({ minDomainSegments: 2, tlds: { allow: false } })
    .lowercase()
    .trim()
    .required()
    .messages({
      'string.email': 'Please provide a valid email address',
      'any.required': 'Email is required',
    }),
});

/**
 * Password update validation schema
 */
export const updatePasswordSchema = Joi.object({
  currentPassword: Joi.string()
    .required()
    .messages({
      'any.required': 'Current password is required',
      'string.empty': 'Current password cannot be empty',
    }),
  newPassword: Joi.string()
    .min(6)
    .max(128)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .required()
    .invalid(Joi.ref('currentPassword'))
    .messages({
      'string.pattern.base':
        'New password must contain at least one uppercase letter, one lowercase letter, and one number',
      'string.min': 'New password must be at least 6 characters long',
      'any.required': 'New password is required',
      'any.invalid': 'New password must be different from current password',
    }),
  confirmNewPassword: Joi.string()
    .valid(Joi.ref('newPassword'))
    .required()
    .messages({
      'any.only': 'Password confirmation does not match',
      'any.required': 'Password confirmation is required',
    }),
});

/**
 * Sanitize user input to prevent XSS attacks
 * @param input - The input string to sanitize
 * @returns Sanitized string
 */
export const sanitizeInput = (input: string): string => {
  return input
    .replace(/[<>]/g, '') // Remove < and >
    .trim();
};

/**
 * Validate and sanitize email
 * @param email - The email to validate and sanitize
 * @returns Sanitized and validated email or throws error
 */
export const validateAndSanitizeEmail = (email: string): string => {
  const sanitized = sanitizeInput(email.toLowerCase().trim());
  const { error } = Joi.string()
    .email({ minDomainSegments: 2, tlds: { allow: false } })
    .validate(sanitized);
  
  if (error) {
    throw new Error('Invalid email format');
  }
  
  return sanitized;
};

/**
 * Check password strength
 * @param password - The password to check
 * @returns Password strength score (0-4)
 */
export const checkPasswordStrength = (password: string): number => {
  let strength = 0;
  
  if (password.length >= 8) strength++;
  if (password.length >= 12) strength++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
  if (/\d/.test(password)) strength++;
  if (/[^a-zA-Z0-9]/.test(password)) strength++;
  
  return Math.min(strength, 4);
};

// ===================================
// Event Validation Schemas
// ===================================

/**
 * Ticket type validation schema (for nested creation)
 */
export const ticketTypeSchema = Joi.object({
  name: Joi.string()
    .trim()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'Ticket type name must be at least 2 characters long',
      'string.max': 'Ticket type name must not exceed 100 characters',
      'any.required': 'Ticket type name is required',
      'string.empty': 'Ticket type name cannot be empty',
    }),
  price: Joi.number()
    .min(0)
    .max(100000)
    .required()
    .messages({
      'number.min': 'Price must be at least 0',
      'number.max': 'Price must not exceed 100,000',
      'any.required': 'Price is required',
    }),
  availableQuantity: Joi.number()
    .integer()
    .min(0)
    .max(100000)
    .required()
    .messages({
      'number.min': 'Available quantity must be at least 0',
      'number.max': 'Available quantity must not exceed 100,000',
      'number.integer': 'Available quantity must be an integer',
      'any.required': 'Available quantity is required',
    }),
});

/**
 * Create event validation schema
 * Validates all required and optional fields for event creation
 */
export const createEventSchema = Joi.object({
  title: Joi.string()
    .trim()
    .min(3)
    .max(200)
    .required()
    .messages({
      'string.min': 'Event title must be at least 3 characters long',
      'string.max': 'Event title must not exceed 200 characters',
      'any.required': 'Event title is required',
      'string.empty': 'Event title cannot be empty',
    }),
  artist: Joi.string()
    .trim()
    .min(2)
    .max(200)
    .required()
    .messages({
      'string.min': 'Artist name must be at least 2 characters long',
      'string.max': 'Artist name must not exceed 200 characters',
      'any.required': 'Artist name is required',
      'string.empty': 'Artist name cannot be empty',
    }),
  category: Joi.string()
    .trim()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'Category must be at least 2 characters long',
      'string.max': 'Category must not exceed 100 characters',
      'any.required': 'Category is required',
      'string.empty': 'Category cannot be empty',
    }),
  date: Joi.string()
    .isoDate()
    .required()
    .messages({
      'string.isoDate': 'Date must be a valid ISO date (YYYY-MM-DD)',
      'any.required': 'Event date is required',
      'string.empty': 'Event date cannot be empty',
    }),
  location: Joi.string()
    .trim()
    .min(3)
    .max(200)
    .required()
    .messages({
      'string.min': 'Location must be at least 3 characters long',
      'string.max': 'Location must not exceed 200 characters',
      'any.required': 'Location is required',
      'string.empty': 'Location cannot be empty',
    }),
  startTime: Joi.string()
    .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .required()
    .messages({
      'string.pattern.base': 'Start time must be in HH:MM format (e.g., 20:00)',
      'any.required': 'Start time is required',
      'string.empty': 'Start time cannot be empty',
    }),
  organizer: Joi.string()
    .trim()
    .min(2)
    .max(200)
    .required()
    .messages({
      'string.min': 'Organizer name must be at least 2 characters long',
      'string.max': 'Organizer name must not exceed 200 characters',
      'any.required': 'Organizer is required',
      'string.empty': 'Organizer cannot be empty',
    }),
  guests: Joi.string()
    .trim()
    .max(500)
    .allow('', null)
    .optional()
    .messages({
      'string.max': 'Guests information must not exceed 500 characters',
    }),
  description: Joi.string()
    .trim()
    .min(10)
    .max(5000)
    .required()
    .messages({
      'string.min': 'Description must be at least 10 characters long',
      'string.max': 'Description must not exceed 5000 characters',
      'any.required': 'Description is required',
      'string.empty': 'Description cannot be empty',
    }),
  imageUrl: Joi.string()
    .uri()
    .allow('', null)
    .optional()
    .messages({
      'string.uri': 'Image URL must be a valid URL',
    }),
  hasSeatMap: Joi.boolean()
    .optional()
    .default(false),
  loyaltyPoints: Joi.number()
    .integer()
    .min(0)
    .max(10000)
    .optional()
    .default(0)
    .messages({
      'number.min': 'Loyalty points must be at least 0',
      'number.max': 'Loyalty points must not exceed 10,000',
      'number.integer': 'Loyalty points must be an integer',
    }),
  ticketTypes: Joi.array()
    .items(ticketTypeSchema)
    .optional()
    .messages({
      'array.base': 'Ticket types must be an array',
    }),
});

/**
 * Update event validation schema
 * All fields are optional for updates
 */
export const updateEventSchema = Joi.object({
  title: Joi.string()
    .trim()
    .min(3)
    .max(200)
    .optional()
    .messages({
      'string.min': 'Event title must be at least 3 characters long',
      'string.max': 'Event title must not exceed 200 characters',
      'string.empty': 'Event title cannot be empty',
    }),
  artist: Joi.string()
    .trim()
    .min(2)
    .max(200)
    .optional()
    .messages({
      'string.min': 'Artist name must be at least 2 characters long',
      'string.max': 'Artist name must not exceed 200 characters',
      'string.empty': 'Artist name cannot be empty',
    }),
  category: Joi.string()
    .trim()
    .min(2)
    .max(100)
    .optional()
    .messages({
      'string.min': 'Category must be at least 2 characters long',
      'string.max': 'Category must not exceed 100 characters',
      'string.empty': 'Category cannot be empty',
    }),
  date: Joi.string()
    .isoDate()
    .optional()
    .messages({
      'string.isoDate': 'Date must be a valid ISO date (YYYY-MM-DD)',
      'string.empty': 'Event date cannot be empty',
    }),
  location: Joi.string()
    .trim()
    .min(3)
    .max(200)
    .optional()
    .messages({
      'string.min': 'Location must be at least 3 characters long',
      'string.max': 'Location must not exceed 200 characters',
      'string.empty': 'Location cannot be empty',
    }),
  startTime: Joi.string()
    .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .optional()
    .messages({
      'string.pattern.base': 'Start time must be in HH:MM format (e.g., 20:00)',
      'string.empty': 'Start time cannot be empty',
    }),
  organizer: Joi.string()
    .trim()
    .min(2)
    .max(200)
    .optional()
    .messages({
      'string.min': 'Organizer name must be at least 2 characters long',
      'string.max': 'Organizer name must not exceed 200 characters',
      'string.empty': 'Organizer cannot be empty',
    }),
  guests: Joi.string()
    .trim()
    .max(500)
    .allow('', null)
    .optional()
    .messages({
      'string.max': 'Guests information must not exceed 500 characters',
    }),
  description: Joi.string()
    .trim()
    .min(10)
    .max(5000)
    .optional()
    .messages({
      'string.min': 'Description must be at least 10 characters long',
      'string.max': 'Description must not exceed 5000 characters',
      'string.empty': 'Description cannot be empty',
    }),
  imageUrl: Joi.string()
    .uri()
    .allow('', null)
    .optional()
    .messages({
      'string.uri': 'Image URL must be a valid URL',
    }),
  hasSeatMap: Joi.boolean()
    .optional(),
  loyaltyPoints: Joi.number()
    .integer()
    .min(0)
    .max(10000)
    .optional()
    .messages({
      'number.min': 'Loyalty points must be at least 0',
      'number.max': 'Loyalty points must not exceed 10,000',
      'number.integer': 'Loyalty points must be an integer',
    }),
}).min(1).messages({
  'object.min': 'At least one field must be provided for update',
});

/**
 * Event filter validation schema
 * Validates query parameters for filtering events
 */
export const eventFilterSchema = Joi.object({
  category: Joi.string()
    .trim()
    .max(100)
    .optional(),
  location: Joi.string()
    .trim()
    .max(200)
    .optional(),
  dateFrom: Joi.string()
    .isoDate()
    .optional()
    .messages({
      'string.isoDate': 'dateFrom must be a valid ISO date (YYYY-MM-DD)',
    }),
  dateTo: Joi.string()
    .isoDate()
    .optional()
    .messages({
      'string.isoDate': 'dateTo must be a valid ISO date (YYYY-MM-DD)',
    }),
  artist: Joi.string()
    .trim()
    .max(200)
    .optional(),
  minPrice: Joi.number()
    .min(0)
    .optional()
    .messages({
      'number.min': 'minPrice must be at least 0',
    }),
  maxPrice: Joi.number()
    .min(0)
    .optional()
    .messages({
      'number.min': 'maxPrice must be at least 0',
    }),
  hasSeatMap: Joi.string()
    .valid('true', 'false')
    .optional(),
  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .optional()
    .default(20)
    .messages({
      'number.min': 'limit must be at least 1',
      'number.max': 'limit must not exceed 100',
      'number.integer': 'limit must be an integer',
    }),
  offset: Joi.number()
    .integer()
    .min(0)
    .optional()
    .default(0)
    .messages({
      'number.min': 'offset must be at least 0',
      'number.integer': 'offset must be an integer',
    }),
  sortBy: Joi.string()
    .valid('date', 'title', 'loyaltyPoints', 'createdAt')
    .optional()
    .default('date')
    .messages({
      'any.only': 'sortBy must be one of: date, title, loyaltyPoints, createdAt',
    }),
  sortOrder: Joi.string()
    .valid('asc', 'desc')
    .optional()
    .default('asc')
    .messages({
      'any.only': 'sortOrder must be either "asc" or "desc"',
    }),
});

/**
 * Create seat validation schema
 */
export const createSeatSchema = Joi.object({
  label: Joi.string()
    .trim()
    .min(1)
    .max(20)
    .required()
    .messages({
      'string.min': 'Seat label must be at least 1 character long',
      'string.max': 'Seat label must not exceed 20 characters',
      'any.required': 'Seat label is required',
      'string.empty': 'Seat label cannot be empty',
    }),
  x: Joi.number()
    .integer()
    .min(0)
    .max(10000)
    .required()
    .messages({
      'number.min': 'X coordinate must be at least 0',
      'number.max': 'X coordinate must not exceed 10,000',
      'number.integer': 'X coordinate must be an integer',
      'any.required': 'X coordinate is required',
    }),
  y: Joi.number()
    .integer()
    .min(0)
    .max(10000)
    .required()
    .messages({
      'number.min': 'Y coordinate must be at least 0',
      'number.max': 'Y coordinate must not exceed 10,000',
      'number.integer': 'Y coordinate must be an integer',
      'any.required': 'Y coordinate is required',
    }),
  price: Joi.number()
    .min(0)
    .max(100000)
    .optional()
    .allow(null)
    .messages({
      'number.min': 'Seat price must be at least 0',
      'number.max': 'Seat price must not exceed 100,000',
    }),
  section: Joi.string()
    .trim()
    .max(100)
    .optional()
    .allow('', null)
    .messages({
      'string.max': 'Section must not exceed 100 characters',
    }),
});

/**
 * Event ID parameter validation
 */
export const eventIdSchema = Joi.object({
  id: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      'number.base': 'Event ID must be a number',
      'number.integer': 'Event ID must be an integer',
      'number.positive': 'Event ID must be a positive number',
      'any.required': 'Event ID is required',
    }),
});

// ===================================
// Ticket Type Validation Schemas
// ===================================

/**
 * Create ticket type validation schema
 * Reuses the existing ticketTypeSchema
 */
export const createTicketTypeSchema = ticketTypeSchema;

/**
 * Update ticket type validation schema
 * All fields are optional for updates
 */
export const updateTicketTypeSchema = Joi.object({
  name: Joi.string()
    .trim()
    .min(2)
    .max(100)
    .optional()
    .messages({
      'string.min': 'Ticket type name must be at least 2 characters long',
      'string.max': 'Ticket type name must not exceed 100 characters',
    }),
  price: Joi.number()
    .min(0)
    .max(100000)
    .optional()
    .messages({
      'number.min': 'Price must be at least 0',
      'number.max': 'Price must not exceed 100,000',
    }),
  availableQuantity: Joi.number()
    .integer()
    .min(0)
    .max(100000)
    .optional()
    .messages({
      'number.min': 'Available quantity must be at least 0',
      'number.max': 'Available quantity must not exceed 100,000',
      'number.integer': 'Available quantity must be an integer',
    }),
});

// ===================================
// Seat Validation Schemas
// ===================================

/**
 * Update seat validation schema
 * All fields are optional for updates
 */
export const updateSeatSchema = Joi.object({
  label: Joi.string()
    .trim()
    .min(1)
    .max(20)
    .optional()
    .messages({
      'string.min': 'Seat label must be at least 1 character long',
      'string.max': 'Seat label must not exceed 20 characters',
    }),
  x: Joi.number()
    .integer()
    .min(0)
    .max(10000)
    .optional()
    .messages({
      'number.min': 'X coordinate must be at least 0',
      'number.max': 'X coordinate must not exceed 10,000',
      'number.integer': 'X coordinate must be an integer',
    }),
  y: Joi.number()
    .integer()
    .min(0)
    .max(10000)
    .optional()
    .messages({
      'number.min': 'Y coordinate must be at least 0',
      'number.max': 'Y coordinate must not exceed 10,000',
      'number.integer': 'Y coordinate must be an integer',
    }),
  price: Joi.number()
    .min(0)
    .max(100000)
    .optional()
    .allow(null)
    .messages({
      'number.min': 'Seat price must be at least 0',
      'number.max': 'Seat price must not exceed 100,000',
    }),
  section: Joi.string()
    .trim()
    .max(100)
    .optional()
    .allow('', null)
    .messages({
      'string.max': 'Section must not exceed 100 characters',
    }),
  isReserved: Joi.boolean()
    .optional()
    .messages({
      'boolean.base': 'isReserved must be a boolean value',
    }),
});

/**
 * Bulk seats creation validation schema
 * Validates an array of seat creation requests
 */
export const bulkSeatsSchema = Joi.object({
  seats: Joi.array()
    .items(createSeatSchema)
    .min(1)
    .max(1000)
    .required()
    .messages({
      'array.min': 'At least one seat must be provided',
      'array.max': 'Cannot create more than 1000 seats at once',
      'any.required': 'Seats array is required',
    }),
});

// ===================================
// Parameter Validation Schemas
// ===================================

/**
 * Ticket type ID parameter validation
 */
export const ticketTypeIdSchema = Joi.object({
  eventId: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      'number.base': 'Event ID must be a number',
      'number.integer': 'Event ID must be an integer',
      'number.positive': 'Event ID must be a positive number',
      'any.required': 'Event ID is required',
    }),
  id: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      'number.base': 'Ticket type ID must be a number',
      'number.integer': 'Ticket type ID must be an integer',
      'number.positive': 'Ticket type ID must be a positive number',
      'any.required': 'Ticket type ID is required',
    }),
});

/**
 * Seat ID parameter validation
 */
export const seatIdSchema = Joi.object({
  eventId: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      'number.base': 'Event ID must be a number',
      'number.integer': 'Event ID must be an integer',
      'number.positive': 'Event ID must be a positive number',
      'any.required': 'Event ID is required',
    }),
  id: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      'number.base': 'Seat ID must be a number',
      'number.integer': 'Seat ID must be an integer',
      'number.positive': 'Seat ID must be a positive number',
      'any.required': 'Seat ID is required',
    }),
});

// ===================================
// Reservation Validation Schemas
// ===================================

/**
 * Create ticket reservation validation schema
 */
export const createReservationSchema = Joi.object({
  userId: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      'number.base': 'User ID must be a number',
      'number.integer': 'User ID must be an integer',
      'number.positive': 'User ID must be a positive number',
      'any.required': 'User ID is required',
    }),
  eventId: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      'number.base': 'Event ID must be a number',
      'number.integer': 'Event ID must be an integer',
      'number.positive': 'Event ID must be a positive number',
      'any.required': 'Event ID is required',
    }),
  seatId: Joi.number()
    .integer()
    .positive()
    .optional()
    .allow(null)
    .messages({
      'number.base': 'Seat ID must be a number',
      'number.integer': 'Seat ID must be an integer',
      'number.positive': 'Seat ID must be a positive number',
    }),
  ticketTypeId: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      'number.base': 'Ticket type ID must be a number',
      'number.integer': 'Ticket type ID must be an integer',
      'number.positive': 'Ticket type ID must be a positive number',
      'any.required': 'Ticket type ID is required',
    }),
});

/**
 * Create paid reservation validation schema
 */
export const createPaidReservationSchema = Joi.object({
  userId: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      'number.base': 'User ID must be a number',
      'number.integer': 'User ID must be an integer',
      'number.positive': 'User ID must be a positive number',
      'any.required': 'User ID is required',
    }),
  eventId: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      'number.base': 'Event ID must be a number',
      'number.integer': 'Event ID must be an integer',
      'number.positive': 'Event ID must be a positive number',
      'any.required': 'Event ID is required',
    }),
  seatId: Joi.number()
    .integer()
    .positive()
    .optional()
    .allow(null)
    .messages({
      'number.base': 'Seat ID must be a number',
      'number.integer': 'Seat ID must be an integer',
      'number.positive': 'Seat ID must be a positive number',
    }),
  ticketTypeId: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      'number.base': 'Ticket type ID must be a number',
      'number.integer': 'Ticket type ID must be an integer',
      'number.positive': 'Ticket type ID must be a positive number',
      'any.required': 'Ticket type ID is required',
    }),
  stripeSessionId: Joi.string()
    .trim()
    .optional()
    .allow('', null)
    .messages({
      'string.base': 'Stripe session ID must be a string',
    }),
  amount: Joi.number()
    .min(0)
    .required()
    .messages({
      'number.base': 'Amount must be a number',
      'number.min': 'Amount must be at least 0',
      'any.required': 'Amount is required',
    }),
});

/**
 * Update paid reservation validation schema
 */
export const updatePaidReservationSchema = Joi.object({
  isPaid: Joi.boolean()
    .optional()
    .messages({
      'boolean.base': 'isPaid must be a boolean value',
    }),
  stripeSessionId: Joi.string()
    .trim()
    .optional()
    .allow('', null)
    .messages({
      'string.base': 'Stripe session ID must be a string',
    }),
  amount: Joi.number()
    .min(0)
    .optional()
    .messages({
      'number.base': 'Amount must be a number',
      'number.min': 'Amount must be at least 0',
    }),
  loyaltyPointsGranted: Joi.number()
    .integer()
    .min(0)
    .optional()
    .messages({
      'number.base': 'Loyalty points must be a number',
      'number.integer': 'Loyalty points must be an integer',
      'number.min': 'Loyalty points must be at least 0',
    }),
});

/**
 * Reservation ID parameter validation
 */
export const reservationIdSchema = Joi.object({
  id: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      'number.base': 'Reservation ID must be a number',
      'number.integer': 'Reservation ID must be an integer',
      'number.positive': 'Reservation ID must be a positive number',
      'any.required': 'Reservation ID is required',
    }),
});


