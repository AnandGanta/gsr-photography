
import express from "express";

import upload from "../middleware/uploadMiddleware.js";
import protect from "../middleware/authMiddleware.js";
import { uploadImage } from "../controllers/uploadController.js";

const router = express.Router();

// Only authenticated administrators can upload images
router.post("/", protect, upload.single("image"), uploadImage);

export default router;
