import { PrismaClient } from '@prisma/client';

export class AdminService {
  private prisma: PrismaClient;

  constructor(prismaClient?: PrismaClient) {
    this.prisma = prismaClient || new PrismaClient();
  }
  /**
   * Obține statistici despre utilizatori
   */
  async getUserStats() {
    // Total utilizatori
    const totalUsers = await this.prisma.user.count();

    // Utilizatori noi în luna curentă
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const newUsersThisMonth = await this.prisma.user.count({
      where: {
        createdAt: {
          gte: startOfMonth,
        },
      },
    });

    // Utilizatori activi (cu cel puțin o rezervare)
    const activeUsers = await this.prisma.user.count({
      where: {
        OR: [
          { ticketReservations: { some: {} } },
          { paidReservations: { some: {} } },
        ],
      },
    });

    // Distribuție pe roluri
    const adminCount = await this.prisma.user.count({
      where: {
        roles: {
          has: 'ADMIN',
        },
      },
    });

    return {
      totalUsers,
      newUsersThisMonth,
      activeUsers,
      adminCount,
      regularUsers: totalUsers - adminCount,
    };
  }

  /**
   * Obține statistici despre evenimente
   */
  async getEventStats() {
    const now = new Date();

    // Total evenimente
    const totalEvents = await this.prisma.event.count();

    // Evenimente viitoare
    const upcomingEvents = await this.prisma.event.count({
      where: {
        date: {
          gte: now,
        },
      },
    });

    // Evenimente trecute
    const pastEvents = await this.prisma.event.count({
      where: {
        date: {
          lt: now,
        },
      },
    });

    // Evenimente pe categorii
    const eventsByCategory = await this.prisma.event.groupBy({
      by: ['category'],
      _count: {
        category: true,
      },
    });

    // Evenimente cu cele mai multe rezervări
    const popularEvents = await this.prisma.event.findMany({
      include: {
        _count: {
          select: {
            ticketReservations: true,
            paidReservations: true,
          },
        },
      },
      orderBy: {
        paidReservations: {
          _count: 'desc',
        },
      },
      take: 5,
    });

    return {
      totalEvents,
      upcomingEvents,
      pastEvents,
      eventsByCategory: eventsByCategory.map(cat => ({
        category: cat.category,
        count: cat._count.category,
      })),
      popularEvents: popularEvents.map(event => ({
        id: event.id,
        title: event.title,
        artist: event.artist,
        totalReservations: event._count.ticketReservations + event._count.paidReservations,
        paidReservations: event._count.paidReservations,
      })),
    };
  }

  /**
   * Obține statistici despre rezervări și venituri
   */
  async getReservationStats() {
    // Total rezervări (plătite și neplătite)
    const totalUnpaidReservations = await this.prisma.ticketReservation.count();
    const totalPaidReservations = await this.prisma.paidReservation.count();

    // Venituri totale
    const revenueData = await this.prisma.paidReservation.aggregate({
      _sum: {
        amount: true,
      },
      _avg: {
        amount: true,
      },
      _count: true,
    });

    // Venituri luna curentă
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const monthlyRevenue = await this.prisma.paidReservation.aggregate({
      where: {
        createdAt: {
          gte: startOfMonth,
        },
      },
      _sum: {
        amount: true,
      },
      _count: true,
    });

    // Venituri pe zi (ultimele 7 zile)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const dailyRevenue = await this.prisma.paidReservation.findMany({
      where: {
        createdAt: {
          gte: sevenDaysAgo,
        },
      },
      select: {
        amount: true,
        createdAt: true,
      },
    });

    // Grupează pe zi
    const revenueByDay: { [key: string]: number } = {};
    dailyRevenue.forEach(reservation => {
      const date = reservation.createdAt.toISOString().split('T')[0];
      revenueByDay[date] = (revenueByDay[date] || 0) + (reservation.amount || 0);
    });

    return {
      totalReservations: totalUnpaidReservations + totalPaidReservations,
      unpaidReservations: totalUnpaidReservations,
      paidReservations: totalPaidReservations,
      totalRevenue: revenueData._sum.amount || 0,
      averageReservationValue: revenueData._avg.amount || 0,
      monthlyRevenue: monthlyRevenue._sum.amount || 0,
      monthlyReservationCount: monthlyRevenue._count,
      dailyRevenue: Object.entries(revenueByDay).map(([date, revenue]) => ({
        date,
        revenue,
      })),
    };
  }

  /**
   * Obține un dashboard complet cu toate statisticile
   */
  async getDashboardStats() {
    const [userStats, eventStats, reservationStats] = await Promise.all([
      this.getUserStats(),
      this.getEventStats(),
      this.getReservationStats(),
    ]);

    return {
      users: userStats,
      events: eventStats,
      reservations: reservationStats,
      generatedAt: new Date(),
    };
  }

  /**
   * Obține lista tuturor utilizatorilor (pentru management)
   */
  async getAllUsers(page = 1, limit = 50) {
    const skip = (page - 1) * limit;

    const [users, totalCount] = await Promise.all([
      this.prisma.user.findMany({
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          roles: true,
          createdAt: true,
          _count: {
            select: {
              ticketReservations: true,
              paidReservations: true,
              wishlistItems: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.user.count(),
    ]);

    return {
      users: users.map(user => ({
        id: user.id,
        email: user.email,
        roles: user.roles,
        createdAt: user.createdAt,
        reservationCount: user._count.ticketReservations + user._count.paidReservations,
        wishlistCount: user._count.wishlistItems,
      })),
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
    };
  }

  /**
   * Șterge un utilizator (doar admin)
   */
  async deleteUser(userId: number) {
    // Verifică dacă există
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Șterge utilizatorul (cascade va șterge și rezervările)
    await this.prisma.user.delete({
      where: { id: userId },
    });

    return { message: 'User deleted successfully', userId };
  }

  /**
   * Actualizează rolul unui utilizator
   */
  async updateUserRole(userId: number, roles: ('USER' | 'ADMIN')[]) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: { roles },
      select: {
        id: true,
        email: true,
        roles: true,
      },
    });

    return updatedUser;
  }

  /**
   * Obține raport detaliat pentru un eveniment specific
   */
  async getEventReport(eventId: number) {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      include: {
        ticketTypes: true,
        _count: {
          select: {
            ticketReservations: true,
            paidReservations: true,
            seats: true,
          },
        },
      },
    });

    if (!event) {
      throw new Error('Event not found');
    }

    // Venituri pentru acest eveniment
    const revenue = await this.prisma.paidReservation.aggregate({
      where: { eventId },
      _sum: { amount: true },
      _count: true,
    });

    // Locuri ocupate
    const occupiedSeats = await this.prisma.seat.count({
      where: {
        eventId,
        isReserved: true,
      },
    });

    return {
      event: {
        id: event.id,
        title: event.title,
        artist: event.artist,
        date: event.date,
        location: event.location,
      },
      ticketTypes: event.ticketTypes,
      stats: {
        totalSeats: event._count.seats,
        occupiedSeats,
        availableSeats: event._count.seats - occupiedSeats,
        unpaidReservations: event._count.ticketReservations,
        paidReservations: event._count.paidReservations,
        totalRevenue: revenue._sum.amount || 0,
      },
    };
  }
}

export const adminService = new AdminService();

