
import { Router } from "express";
import rateLimit from "express-rate-limit";

import {
  getMembers,
  verifyMembership,
  updateMemberDateOfBirth,
  approveMember,
  rejectMember,
  suspendMember,
  reactivateMember
} from "../controllers/member.controller.js";

import {
  authenticate,
  authorize
} from "../middleware/auth.middleware.js";

const router = Router();

const verificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, message: "Too many verification attempts. Please try again later." }
});

// Public QR destination; signed tokens prevent membership-number enumeration.
router.get("/verify", verificationLimiter, verifyMembership);

router.use(
  authenticate,
  authorize("librarian", "admin")
);

router.get("/", getMembers);
router.patch("/:memberId/date-of-birth", updateMemberDateOfBirth);
router.patch("/:memberId/approve", approveMember);
router.patch("/:memberId/reject", rejectMember);
router.patch("/:memberId/suspend", suspendMember);
router.patch("/:memberId/reactivate", reactivateMember);

export default router;
