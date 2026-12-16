import { Router } from "express";
import { createPost, deletePost, listPublishedPosts, updatePost } from "../controllers/content.controller.js";
import { authenticate, authorize } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/", listPublishedPosts);
router.post("/", authenticate, authorize("librarian", "admin"), createPost);
router.patch("/:id", authenticate, authorize("librarian", "admin"), updatePost);
router.delete("/:id", authenticate, authorize("librarian", "admin"), deletePost);

export default router;
