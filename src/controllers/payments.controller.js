import { z } from "zod";
const schema = z.object({ planId: z.string().min(1) });

export async function startCheckout(req, res) {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const url = `https://example.com/checkout?plan=${encodeURIComponent(parsed.data.planId)}&u=${encodeURIComponent(req.user.id)}`;
  res.json({ checkoutUrl: url, status: "created" });
}
