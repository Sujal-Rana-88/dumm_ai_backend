import { Router } from "express";
import { startCheckout } from "../controllers/payments.controller.js";
import { authGuard } from "../middlewares/authGuard.js";
const r = Router();
r.post("/checkout", authGuard, startCheckout);
export default r;
