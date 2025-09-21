import mongoose from "mongoose";
const { Schema } = mongoose;

const MessageSchema = new Schema(
  {
    userId: { type: String, index: true, required: true },
    conversationId: { type: String, index: true, required: true },
    sender: { type: String, enum: ["user", "ai"], required: true },
    text: { type: String, required: true },
    agentId: { type: String, default: null }, // NEW
    ts: { type: Date, default: () => new Date(), index: true },
  },
  { timestamps: false }
);

export const Message = mongoose.model("Message", MessageSchema);
