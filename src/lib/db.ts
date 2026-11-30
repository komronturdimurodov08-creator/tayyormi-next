import { PrismaClient } from "@prisma/client";

/**
 * Prisma klienti — bitta nusxa.
 * Dev rejimida hot-reload har safar yangi ulanish ochmasligi uchun globalThis'da saqlanadi.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
