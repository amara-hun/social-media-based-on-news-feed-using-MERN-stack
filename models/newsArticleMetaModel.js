const mongoose = require("mongoose");
const { Schema } = mongoose;

const newsArticleMetaSchema = new Schema(
  {
    articleId: {
      type: String,
      required: true,
      unique: true,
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
    reports: [{ type: mongoose.Types.ObjectId, ref: "user" }],
    featured: {
      type: Boolean,
      default: false,
    },
    factCheckStatus: {
      type: String,
      default: "unverified",
      enum: ["unverified", "under_review", "verified", "flagged"],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("news_article_meta", newsArticleMetaSchema);
