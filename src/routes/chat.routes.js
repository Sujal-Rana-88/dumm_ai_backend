import { Router } from "express";
import {
  chat,
  listConversations,
  listMessages,
  renameConversation,
  deleteConversation,
}  from "../controllers/chat.controller.js";
import { authGuard } from "../middlewares/authGuard.js";
const r = Router();

r.post("/",authGuard, chat);                                 // { message, level?, conversationId? }
r.get("/conversations",authGuard, listConversations);            // list threads
r.get("/conversations/:id/messages",authGuard, listMessages);    // messages in a thread
r.patch("/conversations/:id",authGuard, renameConversation);     // rename thread
r.delete("/conversations/:id",authGuard, deleteConversation);    // delete thread

export default r;