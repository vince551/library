import { Router } from "express";
import {
  listMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  clearMyNotifications
} from "../controllers/notification.controller.js";
import { authenticate, authorize } from "../middleware/auth.middleware.js";

const router = Router();
router.use(authenticate, authorize("member", "librarian", "admin"));
router.get("/", listMyNotifications);
router.patch("/read-all", markAllNotificationsRead);
router.delete("/", clearMyNotifications);
router.patch("/:id/read", markNotificationRead);
export default router;
