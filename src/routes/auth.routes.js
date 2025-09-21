import { Router } from "express";
import { signup, login, me } from "../controllers/auth.controller.js";
import { authGuard } from "../middlewares/authGuard.js";
const r = Router();
r.post("/signup", signup);
r.post("/login", login);
r.get("/me", authGuard, me);
export default r;
