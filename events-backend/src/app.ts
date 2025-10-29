import express, { Application } from 'express';
import helmet from 'helmet';
import compression from 'compression';
import corsMiddleware from './middleware/cors';
import { generalLimiter } from './middleware/rateLimiter';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { performanceMiddleware, securityHeadersMiddleware, hstsMiddleware } from './middleware/performance';
import logger from './config/logger';
import { config } from './config/env';
import authRoutes from './routes/auth.routes';
import eventRoutes from './routes/event.routes';
import reservationRoutes from './routes/reservation.routes';
import paidReservationRoutes from './routes/paidReservation.routes';
import stripeRoutes from './routes/stripe.routes';
import wishlistRoutes from './routes/wishlist.routes';
import loyaltyPointsRoutes from './routes/loyaltyPoints.routes';
import userRoutes from './routes/user.routes';
import discountRoutes from './routes/discount.routes';
import adminRoutes from './routes/admin.routes';
import healthRoutes from './routes/health.routes';
const app: Application = express();
app.use(helmet());
app.use(securityHeadersMiddleware);
app.use(hstsMiddleware);
app.use(corsMiddleware);
app.use(compression());
app.use(performanceMiddleware);
app.use(`${config.apiPrefix}/stripe/webhook`, stripeRoutes);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(generalLimiter);
app.use((req, _res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });
  next();
});
app.use('/health', healthRoutes);
app.use(`${config.apiPrefix}/auth`, authRoutes);
app.use(`${config.apiPrefix}/events`, eventRoutes);
app.use(`${config.apiPrefix}/reservations`, reservationRoutes);
app.use(`${config.apiPrefix}/paid-reservations`, paidReservationRoutes);
app.use(`${config.apiPrefix}/stripe`, stripeRoutes);
app.use(`${config.apiPrefix}/wishlist`, wishlistRoutes);
app.use(`${config.apiPrefix}/loyalty-points`, loyaltyPointsRoutes);
app.use(`${config.apiPrefix}/users`, userRoutes);
app.use(`${config.apiPrefix}/discounts`, discountRoutes);
app.use(`${config.apiPrefix}/admin`, adminRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
