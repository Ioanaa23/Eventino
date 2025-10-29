import { PrismaClient } from '@prisma/client';
import logger from './logger';
const prisma = new PrismaClient({
  log: [
    {
      emit: 'event',
      level: 'query',
    },
    {
      emit: 'event',
      level: 'error',
    },
    {
      emit: 'event',
      level: 'info',
    },
    {
      emit: 'event',
      level: 'warn',
    },
  ],
});
if (process.env.NODE_ENV === 'development') {
  prisma.$on('query', (e) => {
    logger.debug('Query: ' + e.query);
    logger.debug('Duration: ' + e.duration + 'ms');
  });
}
prisma.$on('error', (e) => {
  logger.error('Prisma Error:', e);
});
prisma.$on('info', (e) => {
  logger.info('Prisma Info:', e);
});
prisma.$on('warn', (e) => {
  logger.warn('Prisma Warning:', e);
});
const gracefulShutdown = async () => {
  await prisma.$disconnect();
  logger.info('Database connection closed');
};

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

export default prisma;
