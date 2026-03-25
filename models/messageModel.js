const mongoose = require("mongoose");
const { Schema } = mongoose;

const messageSchema = new Schema(
  {
    conversation: { type: mongoose.Types.ObjectId, ref: "conversation" },
    sender: { type: mongoose.Types.ObjectId, ref: "user" },
    recipient: { type: mongoose.Types.ObjectId, ref: "user" },
    text: String,
    media: Array,
    reactions: [
      {
        user: { type: mongoose.Types.ObjectId, ref: "user" },
        emoji: String,
      },
    ],
    seenBy: [
      {
        user: { type: mongoose.Types.ObjectId, ref: "user" },
        seenAt: { type: Date, default: Date.now },
      },
    ],
    deletedFor: [{ type: mongoose.Types.ObjectId, ref: "user" }],
    isUnsent: {
      type: Boolean,
      default: false,
    },
    unsentAt: Date,
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("message", messageSchema);
