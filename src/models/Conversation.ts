import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface IConversation {
  userId: Types.ObjectId;
  title: string;
  createdAt: Date;
  updatedAt: Date;
}

type ConversationModel = Model<IConversation>;

const conversationSchema = new Schema<IConversation, ConversationModel>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, default: "New conversation", trim: true },
  },
  { timestamps: true },
);

export const Conversation: ConversationModel =
  (mongoose.models.Conversation as ConversationModel) ||
  mongoose.model<IConversation, ConversationModel>("Conversation", conversationSchema);
