import { Router } from "express";
import express from "express";
import { listFiles, addFile } from "../services/metadata.service.js";

const router = Router();

router.use(express.json());

router.get("/", async (_req, res, next) => {
  try {
    const files = await listFiles();
    res.json(files);
  } catch (err) {
    next(err);
  }
});

export default router;
