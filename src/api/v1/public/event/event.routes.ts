import { Router } from "express";
import { resolveApiKey } from "@shared/middleware/apiKey.middleware";
import { eventController } from "./event.controller";

var router = Router();

router.post("/", resolveApiKey, eventController.create);

export default router;
