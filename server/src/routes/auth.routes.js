import { Router } from "express";
import rateLimit from "express-rate-limit";

import {
  register,
  login,
  logout,
  getMe,
  updateProfilePhoto,
  updateOwnProfile,
  requestPasswordReset,
  completePasswordReset
} from "../controllers/auth.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();

// Authentication endpoints return account and recovery information.
// Do not allow those responses to be stored by browsers or shared caches.
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store, private, max-age=0");
  res.set("Pragma", "no-cache");
  res.set("Expires", "0");
  next();
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts. Please try again later."
  }
});

const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, message: "Too many password reset attempts. Please try again later." }
});

const profilePhotoLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many profile photo changes. Please try again later."
  }
});

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/password-reset/request", passwordResetLimiter, requestPasswordReset);
router.post("/password-reset/complete", passwordResetLimiter, completePasswordReset);
router.post("/logout", logout);
router.get("/me", authenticate, getMe);
router.patch("/photo", authenticate, profilePhotoLimiter, updateProfilePhoto);
router.patch("/profile", authenticate, updateOwnProfile);

export default router;