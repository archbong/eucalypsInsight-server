import request from "supertest";
import app from "../../app";
import { createTestUser, getAccessToken, cleanupTestData } from "../helpers";

let token: string;
let userId: string;

beforeEach(async () => {
    await cleanupTestData();
    const user = await createTestUser({ email: "orgtest@test.com" });
    token  = getAccessToken(user.id, user.email);
    userId = user.id;
});

afterAll(async () => await cleanupTestData());

describe("POST /api/v1/orgs", () => {

    it("should create an organization and return 201", async () => {
        const res = await request(app)
            .post("/api/v1/orgs")
            .set("Authorization", `Bearer ${token}`)
            .send({ name: "My Company", slug: "my-company" });

        expect(res.status).toBe(201);
        expect(res.body.data.slug).toBe("my-company");
        expect(res.body.data.members[0].role).toBe("OWNER");
    });

    it("should return 409 for duplicate slug", async () => {
        await request(app)
            .post("/api/v1/orgs")
            .set("Authorization", `Bearer ${token}`)
            .send({ name: "Company 1", slug: "dup-slug" });

        const res = await request(app)
            .post("/api/v1/orgs")
            .set("Authorization", `Bearer ${token}`)
            .send({ name: "Company 2", slug: "dup-slug" });

        expect(res.status).toBe(409);
    });

    it("should return 400 for invalid slug format", async () => {
        const res = await request(app)
            .post("/api/v1/orgs")
            .set("Authorization", `Bearer ${token}`)
            .send({ name: "My Company", slug: "Invalid Slug!" });

        expect(res.status).toBe(400);
    });

    it("should return 401 without auth token", async () => {
        const res = await request(app)
            .post("/api/v1/orgs")
            .send({ name: "My Company", slug: "no-auth" });

        expect(res.status).toBe(401);
    });
});

describe("GET /api/v1/orgs/:slug", () => {

    it("should return org details for a member", async () => {
        await request(app)
            .post("/api/v1/orgs")
            .set("Authorization", `Bearer ${token}`)
            .send({ name: "My Org", slug: "my-org-get" });

        const res = await request(app)
            .get("/api/v1/orgs/my-org-get")
            .set("Authorization", `Bearer ${token}`);

        expect(res.status).toBe(200);
        expect(res.body.data.slug).toBe("my-org-get");
    });

    it("should return 403 for non-member", async () => {
        await request(app)
            .post("/api/v1/orgs")
            .set("Authorization", `Bearer ${token}`)
            .send({ name: "Private Org", slug: "private-org" });

        const otherUser  = await createTestUser({ email: "other@test.com" });
        const otherToken = getAccessToken(otherUser.id, otherUser.email);

        const res = await request(app)
            .get("/api/v1/orgs/private-org")
            .set("Authorization", `Bearer ${otherToken}`);

        expect(res.status).toBe(403);
    });
});