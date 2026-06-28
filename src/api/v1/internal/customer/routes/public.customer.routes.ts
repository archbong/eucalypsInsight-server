import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import { loadOrg } from "@shared/middleware/org.middleware";
import { customerController } from "../customer.controller";

const router = Router();

router.use(authenticate);

router.get("/:slug/:customerId", loadOrg, customerController.getCustomer);

export default router;