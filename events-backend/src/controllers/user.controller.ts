import { Request, Response } from 'express';
import { userService } from '../services/user.service';
import logger from '../config/logger';

/**
 * Get current user profile
 * @route GET /api/users/profile
 */
export const getUserProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const user = await userService.getPublicUserById(userId);
    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: user,
    });
    return;
  } catch (error: any) {
    logger.error('Error in getUserProfile controller:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user profile',
      error: error.message,
    });
    return;
  }
};

/**
 * Update user email
 * @route PUT /api/users/email
 */
export const updateUserEmail = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const { email } = req.body;
    const updatedUser = await userService.updateEmail(userId, email);

    res.status(200).json({
      success: true,
      message: 'Email updated successfully',
      data: updatedUser,
    });
    return;
  } catch (error: any) {
    logger.error('Error in updateUserEmail controller:', error);

    if (error.message === 'Email is already taken') {
      res.status(409).json({
        success: false,
        message: error.message,
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: 'Failed to update email',
      error: error.message,
    });
    return;
  }
};

/**
 * Change user password
 * @route PUT /api/users/password
 */
export const changePassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const { currentPassword, newPassword } = req.body;

    await userService.updatePassword(userId, currentPassword, newPassword);

    res.status(200).json({
      success: true,
      message: 'Password changed successfully',
    });
    return;
  } catch (error: any) {
    logger.error('Error in changePassword controller:', error);

    if (error.message === 'Current password is incorrect') {
      res.status(401).json({
        success: false,
        message: error.message,
      });
      return;
    }

    if (error.message === 'User not found') {
      res.status(404).json({
        success: false,
        message: error.message,
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: 'Failed to change password',
      error: error.message,
    });
    return;
  }
};

/**
 * Get user's reservation history (both paid and unpaid)
 * @route GET /api/users/reservations/history
 */
export const getReservationHistory = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    // Import services here to avoid circular dependencies
    const { reservationService } = await import('../services/reservation.service');
    const { paidReservationService } = await import('../services/paidReservation.service');

    const [unpaidReservations, paidReservations] = await Promise.all([
      reservationService.getReservationsByUserId(userId),
      paidReservationService.getPaidReservationsByUserId(userId),
    ]);

    // Format response
    const history = {
      unpaid: unpaidReservations.map((r: any) => ({
        id: r.id,
        eventId: r.eventId,
        eventTitle: r.event.title,
        eventDate: r.event.date,
        seatLabel: r.seat?.label || null,
        ticketType: r.ticketType.name,
        price: r.ticketType.price,
        loyaltyPoints: r.loyaltyPointsGranted,
        createdAt: r.createdAt,
        status: 'unpaid',
      })),
      paid: paidReservations.map((pr: any) => ({
        id: pr.id,
        eventId: pr.eventId,
        eventTitle: pr.event.title,
        eventDate: pr.event.date,
        seatLabel: pr.seat?.label || null,
        ticketType: pr.ticketType?.name || 'N/A',
        amount: pr.amount,
        loyaltyPoints: pr.loyaltyPointsGranted,
        createdAt: pr.createdAt,
        status: 'paid',
      })),
      summary: {
        totalUnpaid: unpaidReservations.length,
        totalPaid: paidReservations.length,
        totalReservations: unpaidReservations.length + paidReservations.length,
      },
    };

    res.status(200).json({
      success: true,
      message: 'Reservation history retrieved successfully',
      data: history,
    });
    return;
  } catch (error: any) {
    logger.error('Error in getReservationHistory controller:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get reservation history',
      error: error.message,
    });
    return;
  }
};

/**
 * Delete user account
 * @route DELETE /api/users/account
 */
export const deleteUserAccount = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const { password } = req.body;

    // Verify password before deletion
    const user = await userService.findById(userId);
    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found',
      });
      return;
    }

    const isPasswordValid = await userService.verifyPassword(password, user.password);
    if (!isPasswordValid) {
      res.status(401).json({
        success: false,
        message: 'Incorrect password',
      });
      return;
    }

    // Delete user (cascade will handle reservations, wishlist, etc.)
    await userService.deleteUser(userId);

    res.status(200).json({
      success: true,
      message: 'Account deleted successfully',
    });
    return;
  } catch (error: any) {
    logger.error('Error in deleteUserAccount controller:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete account',
      error: error.message,
    });
    return;
  }
};

