import { Router } from "express";
import { getSecurityEvents } from "../controllers/security.controller.js";
import { authenticate, authorize } from "../middleware/auth.middleware.js";

const router = Router();
router.use(authenticate, authorize("librarian", "admin"));
router.get("/events", getSecurityEvents);
export default router;
