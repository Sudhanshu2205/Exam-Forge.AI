import { Router } from "express";

import { broadcastStatusUpdate } from "../controllers/internal.controller";
import { asyncHandler } from "../utils/async-handler";

export const internalRouter = Router();

internalRouter.post("/status", asyncHandler(broadcastStatusUpdate));
