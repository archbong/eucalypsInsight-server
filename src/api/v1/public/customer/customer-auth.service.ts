// Public Customer Auth — for storefront customer registration/login
import { prisma } from "@lib/prisma";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import logger from "@lib/logger";

const JWT_SECRET = process.env.JWT_ACCESS_SECRET || "dev-secret";
const JWT_EXPIRY = "7d";

export const customerAuthService = {
  async register(
    data: {
      firstName: string;
      lastName?: string;
      email: string;
      phone?: string;
      password: string;
      address?: string;
      city?: string;
      state?: string;
    },
    organizationId: string,
  ) {
    // Check if customer already exists
    const existing = await prisma.customer.findFirst({
      where: { organizationId, email: data.email },
    });
    if (existing) throw new Error("A customer with this email already exists");

    const passwordHash = await bcrypt.hash(data.password, 12);

    const customer = await prisma.customer.create({
      data: {
        firstName: data.firstName,
        lastName: data.lastName || "",
        email: data.email,
        phone: data.phone,
        passwordHash,
        address: data.address,
        city: data.city,
        state: data.state,
        type: "REGISTERED",
        status: "ACTIVE",
        organizationId,
      },
    });

    const token = jwt.sign(
      { customerId: customer.id, email: customer.email, organizationId },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRY },
    );

    const { passwordHash: _, ...safe } = customer;
    return { customer: safe, token };
  },

  async login(email: string, password: string, organizationId: string) {
    const customer = await prisma.customer.findFirst({
      where: { organizationId, email },
    });

    if (!customer || !customer.passwordHash) {
      throw new Error("Invalid email or password");
    }

    const valid = await bcrypt.compare(password, customer.passwordHash);
    if (!valid) throw new Error("Invalid email or password");

    const token = jwt.sign(
      { customerId: customer.id, email: customer.email, organizationId },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRY },
    );

    const { passwordHash: _, ...safe } = customer;
    return { customer: safe, token };
  },

  async getProfile(customerId: string, organizationId: string) {
    const customer = await prisma.customer.findFirst({
      where: { id: customerId, organizationId },
    });
    if (!customer) throw new Error("Customer not found");
    const { passwordHash: _, ...safe } = customer;
    return safe;
  },
};
