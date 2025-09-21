import jwt from "jsonwebtoken";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { User } from "../models/User.js";

// Accepts undefined, "", or null, but validates a URL string if present
const avatarUrlSchema = z.preprocess(
  (v) => (v == null || v === "" ? undefined : v),
  z.string().url().optional()
);

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(2),
  avatarUrl: avatarUrlSchema,
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

function sign(u) {
  const payload = {
    id: u._id.toString(),
    email: u.email,
    name: u.name ?? null,
    avatarUrl: u.avatarUrl ?? null,
  };
  const secret = process.env.JWT_SECRET || "dev";
  return jwt.sign(payload, secret, { expiresIn: "7d" });
}

export async function signup(req, res) {
  // If your client may send JSON like { avatarUrl: null }, this will now pass.
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    console.error("Signup validation error:", flat);
    return res.status(400).json({ error: flat });
  }

  const { email, password, name, avatarUrl } = parsed.data;

  const exists = await User.findOne({ email }).lean();
  if (exists) return res.status(409).json({ error: "User exists" });

  const hash = await bcrypt.hash(password, 10);
  const user = await User.create({
    email,
    name,
    passwordHash: hash,
    avatarUrl: avatarUrl ?? null,
  });

  return res.json({
    user: {
      id: user._id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
    },
    token: sign(user),
  });
}

export async function login(req, res) {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    console.error("Login validation error:", flat);
    return res.status(400).json({ error: flat });
  }

  const { email, password } = parsed.data;

  const user = await User.findOne({ email });
  if (!user) return res.status(401).json({ error: "Invalid credentials" });

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(401).json({ error: "Invalid credentials" });

  return res.json({
    user: {
      id: user._id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
    },
    token: sign(user),
  });
}

export async function me(req, res) {
  const user = await User.findById(req.user?.id).lean();
  if (!user) return res.status(404).json({ error: "Not found" });
  res.json({
    id: user._id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
  });
}
