import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    email: { type: String, unique: true, index: true, required: true },
    name: { type: String, default: null },
    passwordHash: { type: String, required: true },
    avatarUrl: { type: String, default: null }
  },
  { timestamps: true }
);

export const User = mongoose.model("User", UserSchema);
