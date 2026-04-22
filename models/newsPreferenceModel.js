const mongoose = require("mongoose");
const { Schema } = mongoose;

const savedArticleSchema = new Schema(
  {
    articleId: { type: String, required: true },
    uuid: { type: String, default: "" },
    url: { type: String, default: "" },
    title: { type: String, default: "" },
    snippet: { type: String, default: "" },
    description: { type: String, default: "" },
    imageUrl: { type: String, default: "" },
    source: { type: String, default: "" },
    provider: { type: String, default: "" },
    publishedAt: { type: String, default: "" },
    categories: { type: [String], default: [] },
    folder: { type: String, default: "Saved" },
  },
  { _id: false }
);

const readArticleSchema = new Schema(
  {
    articleId: { type: String, required: true },
    title: { type: String, default: "" },
    source: { type: String, default: "" },
    url: { type: String, default: "" },
    imageUrl: { type: String, default: "" },
    category: { type: String, default: "general" },
    readAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const newsPreferenceSchema = new Schema(
  {
    user: {
      type: mongoose.Types.ObjectId,
      ref: "user",
      required: true,
      unique: true,
    },
    interests: {
      type: [String],
      default: ["politics", "business", "tech"],
    },
    hiddenArticleIds: {
      type: [String],
      default: [],
    },
    savedArticles: {
      type: [savedArticleSchema],
      default: [],
    },
    bookmarkFolders: {
      type: [String],
      default: ["Saved", "Current Affairs", "Deep Dive"],
    },
    followedSources: {
      type: [String],
      default: [],
    },
    mutedSources: {
      type: [String],
      default: [],
    },
    likedTopics: {
      type: [String],
      default: [],
    },
    readingHistory: {
      type: [readArticleSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("news_preference", newsPreferenceSchema);
