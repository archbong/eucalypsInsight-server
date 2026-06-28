import { prisma } from "@lib/prisma";
import { beforeAll, afterAll, jest } from "@jest/globals";

beforeAll(async () => {
    await prisma.$connect();
});

afterAll(async () => {
    await prisma.$disconnect();
});

// Silence console logs during tests
global.console.log  = jest.fn();
global.console.error = jest.fn();