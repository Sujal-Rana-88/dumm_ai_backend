import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import "dotenv/config.js";
import { connectMongo } from "./data/mongo.js";
import authRoutes from "./routes/auth.routes.js";
import chatRoutes from "./routes/chat.routes.js";
import paymentsRoutes from "./routes/payments.routes.js";

await connectMongo();

const app = express();
const PORT = Number(process.env.PORT || 3000);

const origins = (process.env.CORS_ORIGIN || "").split(",").filter(Boolean);
app.use(cors({ origin: origins.length ? origins : true }));
app.use(helmet());
app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));

app.get("/health", (_req, res) => res.json({ ok: true, service: "dumbai-backend", mongo: true }));

app.use("/auth", authRoutes);
app.use("/chat", chatRoutes);
app.use("/payments", paymentsRoutes);

app.use((req, res) => res.status(404).json({ error: "Not found", path: req.path }));

app.listen(PORT, () => {
  console.log(`DumbAI backend running on http://localhost:${PORT}`);
});
