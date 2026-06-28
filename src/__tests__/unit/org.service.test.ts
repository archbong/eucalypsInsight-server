import { orgService } from "@v1/system/org/org.service";
import { prisma } from "@lib/prisma";
import {
    createTestUser, createTestOrg,
    createTestMember, cleanupTestData
} from "../helpers";

beforeEach(async () => await cleanupTestData());
afterAll(async  () => await cleanupTestData());

describe("Org Service — createOrg()", () => {

    it("should create an org and assign OWNER role", async () => {
        const user = await createTestUser();
        const org  = await orgService.createOrg({ name: "My Org", slug: "my-org" }, user.id);

        expect(org.name).toBe("My Org");
        expect(org.slug).toBe("my-org");
        expect(org.members[0].role).toBe("OWNER");
        expect(org.members[0].userId).toBe(user.id);
    });

    it("should throw if slug is already taken", async () => {
        const user = await createTestUser();
        await orgService.createOrg({ name: "Org 1", slug: "taken-slug" }, user.id);

        await expect(
            orgService.createOrg({ name: "Org 2", slug: "taken-slug" }, user.id)
        ).rejects.toThrow("This slug is already taken");
    });
});

describe("Org Service — inviteMember()", () => {

    it("should create an invite for a valid email", async () => {
        const owner = await createTestUser({ email: "owner@test.com" });
        const org   = await createTestOrg();
        await createTestMember(org.id, owner.id, "OWNER");

        const invite = await orgService.inviteMember(
            org.id,
            { email: "newmember@test.com", role: "MEMBER" },
            owner.id
        );

        expect(invite.email).toBe("newmember@test.com");
        expect(invite.role).toBe("MEMBER");
        expect(invite.accepted).toBe(false);
    });

    it("should throw if inviter is not OWNER or ADMIN", async () => {
        const member = await createTestUser({ email: "member@test.com" });
        const org    = await createTestOrg();
        await createTestMember(org.id, member.id, "MEMBER");

        await expect(
            orgService.inviteMember(
                org.id,
                { email: "someone@test.com", role: "MEMBER" },
                member.id
            )
        ).rejects.toThrow("You do not have permission to invite members");
    });
});

describe("Org Service — acceptInvite()", () => {

    it("should add user as member on valid invite", async () => {
        const owner   = await createTestUser({ email: "owner2@test.com" });
        const invitee = await createTestUser({ email: "invitee@test.com" });
        const org     = await createTestOrg();
        await createTestMember(org.id, owner.id, "OWNER");

        const invite = await orgService.inviteMember(
            org.id,
            { email: "invitee@test.com", role: "MEMBER" },
            owner.id
        );

        const member = await orgService.acceptInvite(invite.token, invitee.id);
        expect(member.userId).toBe(invitee.id);
        expect(member.role).toBe("MEMBER");
    });

    it("should throw for expired invite", async () => {
        const owner   = await createTestUser({ email: "owner3@test.com" });
        const invitee = await createTestUser({ email: "invitee2@test.com" });
        const org     = await createTestOrg();
        await createTestMember(org.id, owner.id, "OWNER");

        const invite = await orgService.inviteMember(
            org.id,
            { email: "invitee2@test.com", role: "MEMBER" },
            owner.id
        );

        // Force expire the invite
        await prisma.invite.update({
            where: { id: invite.id },
            data:  { expiresAt: new Date(Date.now() - 1000) },
        });

        await expect(
            orgService.acceptInvite(invite.token, invitee.id)
        ).rejects.toThrow("Invite has expired");
    });
});

describe("Org Service — updateMemberRole()", () => {

    it("should update role when requester is OWNER", async () => {
        const owner  = await createTestUser({ email: "owner4@test.com" });
        const member = await createTestUser({ email: "member2@test.com" });
        const org    = await createTestOrg();
        await createTestMember(org.id, owner.id,  "OWNER");
        await createTestMember(org.id, member.id, "MEMBER");

        const updated = await orgService.updateMemberRole(
            org.id, member.id, { role: "ADMIN" }, owner.id
        );

        expect(updated.role).toBe("ADMIN");
    });

    it("should throw if requester is not OWNER", async () => {
        const admin  = await createTestUser({ email: "admin@test.com" });
        const member = await createTestUser({ email: "member3@test.com" });
        const org    = await createTestOrg();
        await createTestMember(org.id, admin.id,  "ADMIN");
        await createTestMember(org.id, member.id, "MEMBER");

        await expect(
            orgService.updateMemberRole(org.id, member.id, { role: "ADMIN" }, admin.id)
        ).rejects.toThrow("Only the owner can change member roles");
    });
});