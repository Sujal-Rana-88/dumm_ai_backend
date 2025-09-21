import { z } from "zod";
import { buildSystemPrompt } from "../utils/prompt.js";
import { generateDumbAIReply } from "../services/gemini.js";
import { Conversation } from "../models/Conversation.js";
import { Message } from "../models/Message.js";
import mongoose from "mongoose";

const chatSchema = z.object({
  message: z.string().min(1),
  agentId: z.enum([
    "baby_teacher",
    "grandma_guide",
    "pub_buddy",
    "smarty_glasses",
    "coach_calm",
  ]),
  conversationId: z.string().optional(), // optional thread id
});

function inferTitle(text) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return "New chat";
  const words = clean.split(" ").slice(0, 6).join(" ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export async function chat(req, res) {
  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { message, agentId, conversationId } = parsed.data;

  // ensure conversation
  let convoId = conversationId;
  if (!convoId) {
    const convo = await Conversation.create({
      userId: req.user.id,
      title: inferTitle(message),
      lastMessage: "",
      lastMessageAt: new Date(),
    });
    convoId = convo._id.toString();
  } else {
    const ok = await Conversation.findOne({ _id: convoId, userId: req.user.id }).lean();
    if (!ok) return res.status(404).json({ error: "Conversation not found" });
  }

  // save user message
  await Message.create({
    userId: req.user.id,
    conversationId: new mongoose.Types.ObjectId(convoId),
    sender: "user",
    text: message,
    agentId, // NEW
  });

  // get AI response
  let reply = "";
  try {
    const system = buildSystemPrompt(agentId);
    reply = await generateDumbAIReply({ system, message, agentId });
  } catch (e) {
    console.error(e);
    reply = "Oops, my brain slipped. Please try again.";
  }

  // save ai reply
  const aiDoc = await Message.create({
    userId: req.user.id,
    conversationId: new mongoose.Types.ObjectId(convoId),
    sender: "ai",
    text: reply,
    agentId, // NEW
  });

  // update conversation summary
  await Conversation.findByIdAndUpdate(convoId, {
    lastMessage: reply.slice(0, 200),
    lastMessageAt: new Date(),
  });

  res.json({ reply, id: aiDoc._id, ts: aiDoc.ts, conversationId: convoId });
}

export async function listConversations(req, res) {
  const docs = await Conversation.find({ userId: req.user.id })
    .sort({ lastMessageAt: -1 })
    .lean();
  res.json(docs.map(d => ({
    id: d._id.toString(),
    title: d.title,
    lastMessage: d.lastMessage ?? "",
    lastMessageAt: d.lastMessageAt ?? d.updatedAt ?? d.createdAt,
  })));
}

export async function listMessages(req, res) {
  const { id } = req.params;
  const limit = Math.min(Number(req.query.limit ?? 200), 500);

  const convo = await Conversation.findOne({ _id: id, userId: req.user.id }).lean();
  if (!convo) return res.status(404).json({ error: "Conversation not found" });

  const docs = await Message.find({ userId: req.user.id, conversationId: id })
    .sort({ ts: 1 }) // oldest -> newest
    .limit(limit)
    .lean();

  res.json(docs.map(d => ({
    id: d._id.toString(),
    sender: d.sender,
    text: d.text,
    ts: d.ts,
    agentId: d.agentId ?? null, // NEW
  })));
}

const renameSchema = z.object({ title: z.string().min(1) });

export async function renameConversation(req, res) {
  const { id } = req.params;
  const parsed = renameSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { title } = parsed.data;

  const updated = await Conversation.findOneAndUpdate(
    { _id: id, userId: req.user.id },
    { title },
    { new: true }
  ).lean();

  if (!updated) return res.status(404).json({ error: "Conversation not found" });
  res.json({ id: updated._id.toString(), title: updated.title });
}

export async function deleteConversation(req, res) {
  const { id } = req.params;
  const convo = await Conversation.findOne({ _id: id, userId: req.user.id }).lean();
  if (!convo) return res.status(404).json({ error: "Conversation not found" });

  await Message.deleteMany({ userId: req.user.id, conversationId: id });
  await Conversation.deleteOne({ _id: id });
  res.json({ ok: true });
}
