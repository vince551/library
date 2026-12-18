import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.middleware.js";
import { getAttendanceRecords, getAttendanceSummary, getMyAttendance, recordAttendanceScan, recordMyAttendance } from "../controllers/attendance.controller.js";

const router = Router();
router.use(authenticate);
router.get("/mine", authorize("member"), getMyAttendance);
router.post("/self", authorize("member"), recordMyAttendance);
router.use(authorize("librarian", "admin"));
router.get("/", getAttendanceRecords);
router.get("/summary", getAttendanceSummary);
router.post("/scan", recordAttendanceScan);
export default router;
