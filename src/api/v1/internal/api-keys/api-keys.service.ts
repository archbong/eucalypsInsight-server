import { prisma } from "@lib/prisma";
import crypto from "crypto";
import { auditService } from "@v1/system/audit/audit.service";

export const apiKeyService = {
  /** List all API keys for an organization (never reveals plain keys) */
  async listKeys(organizationId: string) {
    return prisma.apiKey.findMany({
      where: { organizationId },
      select: {
        id: true,
        name: true,
        revoked: true,
        createdAt: true,
        _count: { select: { usage: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  },

  /** Create a new API key — returns the plain key only once */
  async createKey(organizationId: string, name: string, userId: string) {
    const plainKey = `sk_${crypto.randomBytes(24).toString("hex")}`;
    const keyHash = crypto.createHash("sha256").update(plainKey).digest("hex");

    const key = await prisma.apiKey.create({
      data: {
        keyHash,
        organizationId,
        name: name || "API Key",
      },
    });

    await auditService.log({
      action: "CREATED",
      entity: "ApiKey",
      entityId: key.id,
      organizationId,
      userId,
      metadata: { name: key.name },
    });

    return {
      id: key.id,
      name: key.name,
      createdAt: key.createdAt,
      apiKey: plainKey, // Only time the plain key is returned
    };
  },

  /** Revoke (soft-delete) an API key */
  async revokeKey(keyId: string, organizationId: string, userId: string) {
    const key = await prisma.apiKey.findFirst({
      where: { id: keyId, organizationId },
    });
    if (!key) throw new Error("API key not found");
    if (key.revoked) throw new Error("API key is already revoked");

    await prisma.apiKey.update({
      where: { id: keyId },
      data: { revoked: true },
    });

    // Audit log — non-fatal if it fails
    try {
      await auditService.log({
        action: "DELETED",
        entity: "ApiKey",
        entityId: keyId,
        organizationId,
        userId,
        metadata: { name: key.name },
      });
    } catch {
      /* audit fail shouldn't block revoke */
    }

    return { message: "API key revoked" };
  },
};
