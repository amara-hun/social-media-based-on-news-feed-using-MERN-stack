const mongoose = require("mongoose");
const { Schema } = mongoose;

const newsCommentSchema = new Schema(
  {
    articleId: {
      type: String,
      required: true,
      index: true,
    },
    articleUrl: {
      type: String,
      default: "",
    },
    articleTitle: {
      type: String,
      default: "",
    },
    articleImage: {
      type: String,
      default: "",
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
    tag: {
      type: Object,
      default: null,
    },
    reply: {
      type: mongoose.Types.ObjectId,
      default: null,
    },
    likes: [{ type: mongoose.Types.ObjectId, ref: "user" }],
    reactions: {
      type: [
        {
          user: { type: mongoose.Types.ObjectId, ref: "user" },
          emoji: { type: String, default: "👍" },
        },
      ],
      default: [],
    },
    user: {
      type: mongoose.Types.ObjectId,
      ref: "user",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("news_comment", newsCommentSchema);
