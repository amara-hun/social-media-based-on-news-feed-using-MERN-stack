const mongoose = require("mongoose");
const { Schema } = mongoose;

const newsCacheSchema = new Schema(
  {
    provider: {
      type: String,
      required: true,
      index: true,
    },
    locale: {
      type: String,
      default: "in",
    },
    feedType: {
      type: String,
      default: "category",
    },
    categories: {
      type: [String],
      default: [],
    },
    cacheDate: {
      type: String,
      required: true,
      index: true,
    },
    articles: {
      type: [Schema.Types.Mixed],
      default: [],
    },
    availableCount: {
      type: Number,
      default: 0,
    },
    cachedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

newsCacheSchema.index(
  { provider: 1, locale: 1, feedType: 1, cacheDate: 1, categories: 1 },
  { unique: true }
);

module.exports = mongoose.model("news_cache", newsCacheSchema);
