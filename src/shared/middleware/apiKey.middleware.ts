import { Request, Response, NextFunction } from "express";
import { prisma } from "@lib/prisma";
import crypto from "crypto";

export const resolveApiKey = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const apiKey = req.headers["x-api-key"] as string;

    if (!apiKey) {
        return res.status(401).json({
            success: false,
            message: "API key missing"
        });
    }

    const hash = crypto
        .createHash("sha256")
        .update(apiKey)
        .digest("hex");

    const key = await prisma.apiKey.findFirst({
        where: {
            keyHash: hash,
            revoked: false
        },
        include: {
            organization: true
        }
    });

    if (!key) {
        return res.status(401).json({
            success: false,
            message: "Invalid API key"
        });
    }

    req.org = key.organization;
    next();

}