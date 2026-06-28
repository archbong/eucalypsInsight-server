import request from "supertest";
import app from "../../app";
import { cleanupTestData } from "../helpers";

beforeEach(async () => await cleanupTestData());
afterAll(async  () => await cleanupTestData());

describe("POST /api/v1/auth/register", () => {

    it("should register a user and return 201", async () => {
        const res = await request(app)
            .post("/api/v1/auth/register")
            .send({ firstName: "John", lastName: "Doe", email: "john@test.com", password: "Password@123" });

        expect(res.status).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.data.email).toBe("john@test.com");
    });

    it("should return 409 for duplicate email", async () => {
        await request(app)
            .post("/api/v1/auth/register")
            .send({ firstName: "John", lastName: "Doe", email: "dup@test.com", password: "Password@123" });

        const res = await request(app)
            .post("/api/v1/auth/register")
            .send({ firstName: "Jane", lastName: "Doe", email: "dup@test.com", password: "Password@123" });

        expect(res.status).toBe(409);
        expect(res.body.success).toBe(false);
    });

    it("should return 400 for invalid password", async () => {
        const res = await request(app)
            .post("/api/v1/auth/register")
            .send({ firstName: "John", lastName: "Doe", email: "john2@test.com", password: "weak" });

        expect(res.status).toBe(400);
        expect(res.body.errors.password).toBeDefined();
    });

    it("should return 400 for missing fields", async () => {
        const res = await request(app)
            .post("/api/v1/auth/register")
            .send({ email: "john3@test.com" });

        expect(res.status).toBe(400);
    });
});

describe("POST /api/v1/auth/login", () => {

    beforeEach(async () => {
        await request(app)
            .post("/api/v1/auth/register")
            .send({ firstName: "Test", lastName: "User", email: "logintest@test.com", password: "Password@123" });
    });

    it("should login and return tokens", async () => {
        const res = await request(app)
            .post("/api/v1/auth/login")
            .send({ email: "logintest@test.com", password: "Password@123" });

        expect(res.status).toBe(200);
        expect(res.body.data.accessToken).toBeDefined();
        expect(res.body.data.refreshToken).toBeDefined();
    });

    it("should return 401 for wrong password", async () => {
        const res = await request(app)
            .post("/api/v1/auth/login")
            .send({ email: "logintest@test.com", password: "WrongPass@123" });

        expect(res.status).toBe(401);
    });

    it("should return 401 for non-existent email", async () => {
        const res = await request(app)
            .post("/api/v1/auth/login")
            .send({ email: "nobody@test.com", password: "Password@123" });

        expect(res.status).toBe(401);
    });
});

describe("POST /api/v1/auth/refresh", () => {

    it("should return new access token for valid refresh token", async () => {
        await request(app)
            .post("/api/v1/auth/register")
            .send({ firstName: "Refresh", lastName: "User", email: "refresh@test.com", password: "Password@123" });

        const login = await request(app)
            .post("/api/v1/auth/login")
            .send({ email: "refresh@test.com", password: "Password@123" });

        const res = await request(app)
            .post("/api/v1/auth/refresh")
            .send({ refreshToken: login.body.data.refreshToken });

        expect(res.status).toBe(200);
        expect(res.body.data.accessToken).toBeDefined();
    });

    it("should return 401 for invalid refresh token", async () => {
        const res = await request(app)
            .post("/api/v1/auth/refresh")
            .send({ refreshToken: "invalid-token" });

        expect(res.status).toBe(401);
    });
});

describe("POST /api/v1/auth/logout", () => {

    it("should logout and invalidate session", async () => {
        await request(app)
            .post("/api/v1/auth/register")
            .send({ firstName: "Logout", lastName: "User", email: "logout@test.com", password: "Password@123" });

        const login = await request(app)
            .post("/api/v1/auth/login")
            .send({ email: "logout@test.com", password: "Password@123" });

        const res = await request(app)
            .post("/api/v1/auth/logout")
            .send({ refreshToken: login.body.data.refreshToken });

        expect(res.status).toBe(200);

        // Refresh should now fail
        const refresh = await request(app)
            .post("/api/v1/auth/refresh")
            .send({ refreshToken: login.body.data.refreshToken });

        expect(refresh.status).toBe(401);
    });
});