import { authService } from "@v1/system/auth/auth.service";
import { prisma } from "@lib/prisma";
import bcrypt from "bcryptjs";
import { createTestUser, cleanupTestData } from "../helpers";

beforeEach(async () => await cleanupTestData());
afterAll(async  () => await cleanupTestData());

describe("Auth Service — register()", () => {

    it("should register a new user successfully", async () => {
        const user = await authService.register({
            firstName: "John",
            lastName:  "Doe",
            email:     "john@test.com",
            password:  "Password@123",
        });

        expect(user.email).toBe("john@test.com");
        expect(user.firstName).toBe("John");
        expect((user as any).hashedPassword).toBeUndefined(); // not returned
    });

    it("should hash the password before saving", async () => {
        await authService.register({
            firstName: "Jane",
            lastName:  "Doe",
            email:     "jane@test.com",
            password:  "Password@123",
        });

        const dbUser = await prisma.user.findUnique({ where: { email: "jane@test.com" } });
        expect(dbUser?.hashedPassword).not.toBe("Password@123");
        expect(await bcrypt.compare("Password@123", dbUser!.hashedPassword)).toBe(true);
    });

    it("should throw if email already exists", async () => {
        await authService.register({
            firstName: "John", lastName: "Doe",
            email: "duplicate@test.com", password: "Password@123",
        });

        await expect(
            authService.register({
                firstName: "Jane", lastName: "Doe",
                email: "duplicate@test.com", password: "Password@123",
            })
        ).rejects.toThrow("A user with this email already exists");
    });
});

describe("Auth Service — login()", () => {

    it("should return tokens on valid credentials", async () => {
        await authService.register({
            firstName: "John", lastName: "Doe",
            email: "login@test.com", password: "Password@123",
        });

        const result = await authService.login(
            { email: "login@test.com", password: "Password@123" },
            { ipAddress: "127.0.0.1", userAgent: "jest" }
        );

        expect(result.accessToken).toBeDefined();
        expect(result.refreshToken).toBeDefined();
        expect(result.user.email).toBe("login@test.com");
    });

    it("should throw on invalid email", async () => {
        await expect(
            authService.login(
                { email: "notfound@test.com", password: "Password@123" },
                {}
            )
        ).rejects.toThrow("Invalid email or password");
    });

    it("should throw on invalid password", async () => {
        await authService.register({
            firstName: "John", lastName: "Doe",
            email: "wrongpass@test.com", password: "Password@123",
        });

        await expect(
            authService.login(
                { email: "wrongpass@test.com", password: "WrongPassword@1" },
                {}
            )
        ).rejects.toThrow("Invalid email or password");
    });

    it("should create a session on login", async () => {
        await authService.register({
            firstName: "John", lastName: "Doe",
            email: "session@test.com", password: "Password@123",
        });

        const result = await authService.login(
            { email: "session@test.com", password: "Password@123" },
            { ipAddress: "127.0.0.1" }
        );

        const session = await prisma.session.findUnique({ where: { token: result.refreshToken } });
        expect(session).toBeDefined();
        expect(session?.ipAddress).toBe("127.0.0.1");
    });
});

describe("Auth Service — refreshAccessToken()", () => {

    it("should return a new access token for valid refresh token", async () => {
        await authService.register({
            firstName: "John", lastName: "Doe",
            email: "refresh@test.com", password: "Password@123",
        });

        const { refreshToken } = await authService.login(
            { email: "refresh@test.com", password: "Password@123" },
            {}
        );

        const result = await authService.refreshAccessToken(refreshToken);
        expect(result.accessToken).toBeDefined();
    });

    it("should throw for invalid refresh token", async () => {
        await expect(
            authService.refreshAccessToken("invalid-token")
        ).rejects.toThrow("Invalid or expired refresh token");
    });
});

describe("Auth Service — logout()", () => {

    it("should delete the session on logout", async () => {
        await authService.register({
            firstName: "John", lastName: "Doe",
            email: "logout@test.com", password: "Password@123",
        });

        const { refreshToken } = await authService.login(
            { email: "logout@test.com", password: "Password@123" },
            {}
        );

        await authService.logout(refreshToken);
        const session = await prisma.session.findUnique({ where: { token: refreshToken } });
        expect(session).toBeNull();
    });
});