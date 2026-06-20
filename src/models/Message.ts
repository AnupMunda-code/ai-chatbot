import mongoose, { Schema, type Model, type Types } from "mongoose";

export type MessageRole = "user" | "assistant";

export interface IMessage {
  conversationId: Types.ObjectId;
  role: MessageRole;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

type MessageModel = Model<IMessage>;

const messageSchema = new Schema<IMessage, MessageModel>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
  },
  { timestamps: true },
);

export const Message: MessageModel =
  (mongoose.models.Message as MessageModel) ||
  mongoose.model<IMessage, MessageModel>("Message", messageSchema);
