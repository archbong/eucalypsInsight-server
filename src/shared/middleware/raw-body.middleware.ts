import { Request, Response, NextFunction } from "express";

export const rawBodyMiddleware = (req: Request, res: Response, next: NextFunction) => {
  let data = "";
  req.on("data", (chunk: Buffer) => {
    data += chunk.toString();
  });
  req.on("end", () => {
    req.rawBody = data;
    next();
  });
};
