import { Router } from "express";
import { resolveApiKey } from "@shared/middleware/apiKey.middleware";
import { blogController } from "../blog/blog.controller";

var router = Router();

router.post("/subscribe", resolveApiKey, blogController.subscribe);

export default router;
