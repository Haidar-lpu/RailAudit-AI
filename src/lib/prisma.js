import { PrismaClient } from '@prisma/client';

/**
 * Centralized PrismaClient Singleton for Next.js (Server-Side Only).
 *
 * Prevents instantiating multiple database client instances during Next.js hot-module reloading (HMR)
 * in development environments, which would otherwise exhaust PostgreSQL connection pool limits.
 *
 * In production, a single instance is instantiated and reused across requests.
 */

const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export default prisma;

