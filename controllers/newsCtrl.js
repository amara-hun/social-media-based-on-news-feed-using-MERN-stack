const NewsPreference = require("../models/newsPreferenceModel");
const NewsComment = require("../models/newsCommentModel");
const NewsArticleMeta = require("../models/newsArticleMetaModel");
const NewsCache = require("../models/newsCacheModel");
const Posts = require("../models/postModel");
const { fetchTopNews, getNewsCacheSummary, normalizeArticle } = require("../utils/newsService");

const DEFAULT_INTERESTS = [
  "politics",
  "business",
  "tech",
  "sports",
  "science",
  "health",
  "entertainment",
];

const SENTIMENT_KEYWORDS = {
  positive: [
    "growth",
    "gain",
    "improves",
    "improve",
    "record",
    "win",
    "boost",
    "success",
    "breakthrough",
  ],
  negative: [
    "crisis",
    "attack",
    "war",
    "decline",
    "loss",
    "protest",
    "arrest",
    "scam",
    "violence",
  ],
};

const ensurePreferences = async (userId) => {
  let preferences = await NewsPreference.findOne({ user: userId });

  if (!preferences) {
    preferences = await NewsPreference.create({
      user: userId,
      interests: DEFAULT_INTERESTS.slice(0, 3),
    });
  }

  return preferences;
};

const pickCategories = ({ tab, topic, interests, likedTopics }) => {
  if (tab === "saved") return [];
  if (tab === "trending") return [];
  if (topic) return [topic];
  if (tab === "because_you_liked" && likedTopics.length > 0) return likedTopics.slice(0, 3);
  return interests.length > 0 ? interests : DEFAULT_INTERESTS.slice(0, 3);
};

const parseRequestedInterests = (rawInterests) => {
  if (!rawInterests) return [];

  return String(rawInterests)
    .split(",")
    .map((item) => item.toLowerCase().trim())
    .filter(Boolean);
};

const getPageSlice = (items, page = 1, limit = 6) => {
  const start = (page - 1) * limit;
  return items.slice(start, start + limit);
};

const normalizeLookupValue = (value = "") =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");

const mergeSavedArticleSnapshot = (article = {}, fallbacks = {}) => {
  const inferredArticleId =
    article.articleId || article.uuid || article.url || fallbacks.articleId || "";
  const inferredUrl =
    article.url ||
    fallbacks.url ||
    (String(inferredArticleId).startsWith("http") ? inferredArticleId : "");

  return {
    articleId: inferredArticleId,
    uuid: article.uuid || fallbacks.uuid || inferredArticleId,
    url: inferredUrl,
    title: article.title || fallbacks.title || "",
    snippet: article.snippet || article.description || fallbacks.snippet || fallbacks.description || "",
    description:
      article.description || article.snippet || fallbacks.description || fallbacks.snippet || "",
    imageUrl: article.imageUrl || article.image_url || fallbacks.imageUrl || "",
    source: article.source || fallbacks.source || "",
    provider: article.provider || fallbacks.provider || "",
    publishedAt: article.publishedAt || article.published_at || fallbacks.publishedAt || "",
    categories: Array.isArray(article.categories) && article.categories.length > 0
      ? article.categories
      : fallbacks.categories || [],
    folder: article.folder || fallbacks.folder || "Saved",
  };
};

const isRenderableSavedArticle = (article = {}) => {
  const resolvedUrl =
    article.url || (String(article.articleId || "").startsWith("http") ? article.articleId : "");

  return Boolean(
    article.articleId &&
      resolvedUrl &&
      (article.title || article.snippet || article.description || article.imageUrl)
  );
};

const findCachedArticleMatch = async (article = {}) => {
  const articleId = article.articleId || article.uuid || article.url;
  const normalizedTitle = normalizeLookupValue(article.title);
  const normalizedSource = normalizeLookupValue(article.source);

  if (!articleId && !normalizedTitle) return null;

  const recentCaches = await NewsCache.find({})
    .sort({ cacheDate: -1, cachedAt: -1 })
    .limit(12)
    .select("articles");

  for (const cacheEntry of recentCaches) {
    const matched = (cacheEntry.articles || []).find((cachedArticle) => {
      const normalizedCached = normalizeArticle(cachedArticle);
      if (articleId && normalizedCached.articleId === articleId) return true;

      const cachedTitle = normalizeLookupValue(normalizedCached.title);
      const cachedSource = normalizeLookupValue(normalizedCached.source);

      return (
        normalizedTitle &&
        normalizedTitle === cachedTitle &&
        (!normalizedSource || !cachedSource || normalizedSource === cachedSource)
      );
    });

    if (matched) {
      return normalizeArticle(matched);
    }
  }

  return null;
};

const repairSavedArticles = async (preferences) => {
  const savedArticles = Array.isArray(preferences.savedArticles) ? preferences.savedArticles : [];
  if (savedArticles.length === 0) return preferences;

  const articleIds = savedArticles
    .map((article) => article.articleId || article.uuid || article.url)
    .filter(Boolean);

  const [metas, comments] = await Promise.all([
    NewsArticleMeta.find({ articleId: { $in: articleIds } }).select(
      "articleId articleUrl articleTitle articleImage"
    ),
    NewsComment.find({ articleId: { $in: articleIds } }).select(
      "articleId articleUrl articleTitle articleImage"
    ),
  ]);

  const metaMap = metas.reduce((acc, item) => {
    acc[item.articleId] = item;
    return acc;
  }, {});
  const commentMap = comments.reduce((acc, item) => {
    if (!acc[item.articleId]) acc[item.articleId] = item;
    return acc;
  }, {});
  const readingHistoryMap = (preferences.readingHistory || []).reduce((acc, item) => {
    acc[item.articleId] = item;
    return acc;
  }, {});

  let changed = false;

  const repairedArticles = await Promise.all(
    savedArticles.map(async (rawArticle) => {
      const article = rawArticle.toObject ? rawArticle.toObject() : rawArticle;
      const lookupKey = article.articleId || article.uuid || article.url;
      const meta = metaMap[lookupKey];
      const comment = commentMap[lookupKey];
      const history = readingHistoryMap[lookupKey];
      const cachedArticle = await findCachedArticleMatch(article);

      const repairedArticle = mergeSavedArticleSnapshot(article, {
        articleId: lookupKey || cachedArticle?.articleId,
        uuid: article.uuid || lookupKey || cachedArticle?.uuid,
        url: article.url || meta?.articleUrl || comment?.articleUrl || history?.url || cachedArticle?.url || "",
        title: article.title || meta?.articleTitle || comment?.articleTitle || history?.title || cachedArticle?.title || "",
        snippet: article.snippet || article.description || cachedArticle?.snippet || history?.title || "",
        description: article.description || article.snippet || cachedArticle?.description || history?.title || "",
        imageUrl:
          article.imageUrl ||
          meta?.articleImage ||
          comment?.articleImage ||
          history?.imageUrl ||
          cachedArticle?.imageUrl ||
          "",
        source: article.source || history?.source || cachedArticle?.source || "",
        provider: article.provider || cachedArticle?.provider || "",
        publishedAt: article.publishedAt || cachedArticle?.publishedAt || "",
        categories:
          (Array.isArray(article.categories) && article.categories.length > 0
            ? article.categories
            : cachedArticle?.categories) || (history?.category ? [history.category] : []),
        folder: article.folder || "Saved",
      });

      if (JSON.stringify(article) !== JSON.stringify(repairedArticle)) {
        changed = true;
      }

      return repairedArticle;
    })
  );

  const nextSavedArticles = repairedArticles.filter(isRenderableSavedArticle);

  if (nextSavedArticles.length !== savedArticles.length) {
    changed = true;
  }

  if (changed) {
    const updatedPreferences = await NewsPreference.findOneAndUpdate(
      { _id: preferences._id },
      { $set: { savedArticles: nextSavedArticles } },
      { new: true }
    );

    return updatedPreferences || preferences;
  }

  preferences.savedArticles = nextSavedArticles;
  return preferences;
};

const getTopicScore = (article = {}, preferences) => {
  const articleTopics = [...(article.categories || []), article.topic].filter(Boolean);
  return articleTopics.reduce((score, topic) => {
    const normalizedTopic = String(topic).toLowerCase();
    if (preferences.interests.includes(normalizedTopic)) score += 3;
    if (preferences.likedTopics.includes(normalizedTopic)) score += 5;
    return score;
  }, 0);
};

const detectSentiment = (article) => {
  const text = `${article.title || ""} ${article.snippet || ""}`.toLowerCase();
  const positive = SENTIMENT_KEYWORDS.positive.filter((word) => text.includes(word)).length;
  const negative = SENTIMENT_KEYWORDS.negative.filter((word) => text.includes(word)).length;

  if (positive === negative) return "neutral";
  return positive > negative ? "positive" : "negative";
};

const getHoursOld = (article) => {
  const publishedAt = article.publishedAt ? new Date(article.publishedAt) : null;
  if (!publishedAt || Number.isNaN(publishedAt.getTime())) return 999;
  return (Date.now() - publishedAt.getTime()) / 36e5;
};

const addComputedFields = (article, preferences) => {
  const hoursOld = getHoursOld(article);
  const source = (article.source || "").trim();

  return {
    ...article,
    topic: article.categories?.[0] || "general",
    sentiment: detectSentiment(article),
    isBreaking: hoursOld <= 8,
    isSourceFollowed: preferences.followedSources.includes(source),
    isSourceMuted: preferences.mutedSources.includes(source),
  };
};

const getTrendingScore = (article, preferences) => {
  const likes = Array.isArray(article.likes) ? article.likes.length : 0;
  const reactions = Array.isArray(article.reactions) ? article.reactions.length : 0;
  const comments = Number(article.commentCount || 0);
  const topicScore = getTopicScore(article, preferences);
  const recencyScore = Math.max(0, 36 - getHoursOld(article));
  const generalMixPenalty = article.feedType === "general" ? 4 : 0;

  return (
    recencyScore +
    topicScore * 2 +
    likes * 5 +
    reactions * 4 +
    comments * 6 +
    (article.isBreaking ? 18 : 0) +
    (article.featured ? 10 : 0) +
    (article.isSourceFollowed ? 8 : 0) -
    generalMixPenalty
  );
};

const articleMatchesSelectedCategories = (article, categories = []) => {
  if (categories.length === 0) return true;

  const articleTopics = [...(article.categories || []), article.topic]
    .filter(Boolean)
    .map((item) => String(item).toLowerCase());

  return categories.some((category) => articleTopics.includes(String(category).toLowerCase()));
};

const getArticleTopics = (article = {}) =>
  [...(article.categories || []), article.topic]
    .filter(Boolean)
    .map((item) => String(item).toLowerCase());

const buildCategoryMixedFeed = (articles = [], categories = []) => {
  if (categories.length === 0) {
    return [...articles];
  }

  const normalizedCategories = [...new Set(categories.map((category) => String(category).toLowerCase()))];
  const categoryBuckets = normalizedCategories.reduce((acc, category) => {
    acc[category] = [];
    return acc;
  }, {});
  const outsideArticles = [];

  articles.forEach((article) => {
    const articleTopics = getArticleTopics(article);
    const matchedCategory = normalizedCategories.find((category) => articleTopics.includes(category));

    if (matchedCategory) {
      categoryBuckets[matchedCategory].push(article);
      return;
    }

    outsideArticles.push(article);
  });

  const mixedFeed = [];
  const seenArticleIds = new Set();
  let outsideIndex = 0;
  let hasRemainingCategoryArticles = normalizedCategories.some(
    (category) => categoryBuckets[category].length > 0
  );

  while (hasRemainingCategoryArticles || outsideIndex < outsideArticles.length) {
    let appendedInRound = false;

    normalizedCategories.forEach((category) => {
      while (categoryBuckets[category].length > 0) {
        const nextArticle = categoryBuckets[category].shift();
        const articleKey = nextArticle.articleId || nextArticle.url;
        if (articleKey && seenArticleIds.has(articleKey)) {
          continue;
        }

        if (articleKey) {
          seenArticleIds.add(articleKey);
        }
        mixedFeed.push(nextArticle);
        appendedInRound = true;
        break;
      }
    });

    if (normalizedCategories.length > 2 && outsideIndex < outsideArticles.length) {
      const outsideArticle = outsideArticles[outsideIndex];
      outsideIndex += 1;
      const outsideKey = outsideArticle.articleId || outsideArticle.url;

      if (!outsideKey || !seenArticleIds.has(outsideKey)) {
        if (outsideKey) {
          seenArticleIds.add(outsideKey);
        }
        mixedFeed.push(outsideArticle);
      }
    }

    hasRemainingCategoryArticles = normalizedCategories.some(
      (category) => categoryBuckets[category].length > 0
    );

    if (!appendedInRound && !hasRemainingCategoryArticles && outsideIndex >= outsideArticles.length) {
      break;
    }
  }

  return mixedFeed;
};

const enrichArticlesWithMeta = async (articles = [], preferences) => {
  const articleIds = articles.map((article) => article.articleId);
  const metas = await NewsArticleMeta.find({ articleId: { $in: articleIds } }).select(
    "articleId likes reactions featured factCheckStatus reports"
  );
  const commentCounts = await NewsComment.aggregate([
    { $match: { articleId: { $in: articleIds } } },
    { $group: { _id: "$articleId", count: { $sum: 1 } } },
  ]);
  const metaMap = metas.reduce((acc, item) => {
    acc[item.articleId] = item;
    return acc;
  }, {});
  const commentCountMap = commentCounts.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {});

  return articles.map((article) => ({
    ...addComputedFields(article, preferences),
    likes: metaMap[article.articleId]?.likes || [],
    reactions: metaMap[article.articleId]?.reactions || [],
    commentCount: commentCountMap[article.articleId] || 0,
    featured: metaMap[article.articleId]?.featured || false,
    factCheckStatus: metaMap[article.articleId]?.factCheckStatus || "unverified",
    reports: metaMap[article.articleId]?.reports || [],
  }));
};

const extractTrendingTopics = (articles = [], comments = []) => {
  const topicCounts = {};

  articles.forEach((article) => {
    (article.categories || [article.topic || "general"]).forEach((topic) => {
      const normalized = String(topic).toLowerCase();
      topicCounts[normalized] = (topicCounts[normalized] || 0) + 2;
    });
  });

  comments.forEach((comment) => {
    const words = String(comment.content || "")
      .toLowerCase()
      .match(/[a-z]{4,}/g);
    (words || []).slice(0, 6).forEach((word) => {
      topicCounts[word] = (topicCounts[word] || 0) + 1;
    });
  });

  return Object.entries(topicCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([topic]) => topic);
};

const shapeArticleSnapshot = (article) => ({
  articleId: article.articleId,
  uuid: article.uuid || article.articleId,
  url: article.url || "",
  title: article.title || "",
  snippet: article.snippet || article.description || "",
  description: article.description || article.snippet || "",
  imageUrl: article.imageUrl || article.image_url || "",
  source: article.source || "",
  provider: article.provider || "",
  publishedAt: article.publishedAt || article.published_at || "",
  categories: article.categories || [],
  folder: article.folder || "Saved",
});

const touchLikedTopics = (preferences, article = {}) => {
  const topics = [...(article.categories || []), article.topic].filter(Boolean);
  topics.forEach((topic) => {
    const normalized = String(topic).toLowerCase();
    if (!preferences.likedTopics.includes(normalized)) {
      preferences.likedTopics.push(normalized);
    }
  });
};

const buildPostPayload = (article, user, mode = "share") => {
  const discussionText =
    mode === "discuss"
      ? `Discussing this news: ${article.title}\n\n${article.snippet || ""}\n\nRead more: ${article.url}`
      : `Shared from Social HUB News:\n${article.title}\n\n${article.snippet || ""}\n\nSource: ${article.source}\n${article.url}`;

  return new Posts({
    content: discussionText,
    images: article.imageUrl
      ? [{ url: article.imageUrl, public_id: `news_${article.articleId}` }]
      : [],
    user: user._id,
  });
};

const newsCtrl = {
  getProviderSummary: async (req, res) => {
    try {
      res.json({
        date: new Date().toISOString().slice(0, 10),
        providers: await getNewsCacheSummary(),
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  getFeed: async (req, res) => {
    try {
      const preferences = await repairSavedArticles(await ensurePreferences(req.user._id));
      const tab = (req.query.tab || "for_you").toLowerCase();
      const topic = (req.query.topic || "").toLowerCase();
      const requestedInterests = parseRequestedInterests(req.query.interests);
      const page = Number(req.query.page || 1);
      const limit = Number(req.query.limit || 6);

      if (tab === "saved") {
        const visibleSaved = preferences.savedArticles.filter(
          (article) =>
            !preferences.hiddenArticleIds.includes(article.articleId) &&
            !preferences.mutedSources.includes(article.source)
        );
        const enrichedSaved = await enrichArticlesWithMeta(visibleSaved, preferences);

        return res.json({
          articles: getPageSlice(enrichedSaved, page, limit),
          result: enrichedSaved.length,
          hasMore: enrichedSaved.length > page * limit,
          feedMode: "saved",
          appliedCategories: [],
          preferences,
          trendingTopics: extractTrendingTopics(enrichedSaved),
          readingHistory: preferences.readingHistory.slice(0, 8),
        });
      }

      const categories = pickCategories({
        tab,
        topic,
        interests: requestedInterests.length > 0 ? requestedInterests : preferences.interests,
        likedTopics: preferences.likedTopics,
      });

      const isSingleCategoryFeed = tab !== "trending" && categories.length === 1;
      const isMultiCategoryFeed = tab !== "trending" && categories.length >= 2;
      const includeGeneralMix = tab === "trending" || (!topic && categories.length > 2);
      const fetchPage = tab === "trending" ? 1 : page;
      const fetchLimit =
        tab === "trending"
          ? Math.max(limit, 36)
          : isSingleCategoryFeed
          ? Math.max(limit, 24)
          : isMultiCategoryFeed
          ? Math.max(limit * 2, includeGeneralMix ? 54 : 48)
          : Math.max(limit, includeGeneralMix ? 42 : 30);

      const { articles, totalAvailable, hasMore } = await fetchTopNews({
        token: process.env.THENEWS_API_TOKEN,
        categories,
        page: fetchPage,
        limit: fetchLimit,
        locale: process.env.THENEWS_API_LOCALE || "in",
        includeGeneral: includeGeneralMix,
      });

      const filteredArticles = articles.filter(
        (article) =>
          !preferences.hiddenArticleIds.includes(article.articleId) &&
          !preferences.mutedSources.includes(article.source)
      );

      const enrichedArticles = await enrichArticlesWithMeta(filteredArticles, preferences);
      const categoryScopedArticles =
        tab === "trending" || categories.length === 0
          ? enrichedArticles
          : enrichedArticles.filter((article) => articleMatchesSelectedCategories(article, categories));
      const sortedArticles =
        tab === "trending"
          ? [...categoryScopedArticles].sort(
              (a, b) => getTrendingScore(b, preferences) - getTrendingScore(a, preferences)
            )
          : tab === "because_you_liked"
          ? [...categoryScopedArticles].sort(
              (a, b) => getTopicScore(b, preferences) - getTopicScore(a, preferences)
            )
          : buildCategoryMixedFeed(
              includeGeneralMix ? enrichedArticles : categoryScopedArticles,
              categories
            );

      const commentSample = await NewsComment.find({})
        .sort("-createdAt")
        .limit(60)
        .select("content");

      res.json({
        articles: getPageSlice(sortedArticles, page, limit),
        result: totalAvailable || sortedArticles.length,
        hasMore: sortedArticles.length > page * limit || hasMore,
        feedMode: tab,
        appliedCategories: categories,
        preferences,
        trendingTopics: extractTrendingTopics(sortedArticles, commentSample),
        readingHistory: preferences.readingHistory.slice(0, 8),
      });
    } catch (err) {
      const statusCode = err.statusCode >= 400 ? err.statusCode : 500;
      return res.status(statusCode).json({ msg: err.message });
    }
  },

  getPreferences: async (req, res) => {
    try {
      const preferences = await repairSavedArticles(await ensurePreferences(req.user._id));
      res.json({ preferences });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  updatePreferences: async (req, res) => {
    try {
      const interests = Array.isArray(req.body.interests)
        ? req.body.interests.map((item) => String(item).toLowerCase().trim()).filter(Boolean)
        : [];

      const preferences = await ensurePreferences(req.user._id);
      preferences.interests = interests.length > 0 ? interests : DEFAULT_INTERESTS.slice(0, 3);
      await preferences.save();

      res.json({
        msg: "News interests updated.",
        preferences,
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  saveArticle: async (req, res) => {
    try {
      const article = normalizeArticle(req.body);
      const folder = String(req.body.folder || "Saved").trim() || "Saved";
      if (!article.articleId) {
        return res.status(400).json({ msg: "Article id is required." });
      }

      const preferences = await repairSavedArticles(await ensurePreferences(req.user._id));
      const existingIndex = preferences.savedArticles.findIndex(
        (item) => item.articleId === article.articleId
      );
      const snapshot = mergeSavedArticleSnapshot(shapeArticleSnapshot(article), { folder });

      if (existingIndex >= 0) {
        preferences.savedArticles[existingIndex] = {
          ...preferences.savedArticles[existingIndex].toObject(),
          ...snapshot,
        };
      } else {
        preferences.savedArticles.unshift(snapshot);
      }

      if (!preferences.bookmarkFolders.includes(folder)) {
        preferences.bookmarkFolders.push(folder);
      }

      await preferences.save();

      res.json({
        msg: "Article saved.",
        savedArticles: preferences.savedArticles,
        preferences,
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  unsaveArticle: async (req, res) => {
    try {
      const { articleId } = req.body;
      const preferences = await repairSavedArticles(await ensurePreferences(req.user._id));
      preferences.savedArticles = preferences.savedArticles.filter(
        (item) => item.articleId !== articleId
      );
      await preferences.save();

      res.json({
        msg: "Article removed from saved items.",
        savedArticles: preferences.savedArticles,
        preferences,
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  updateBookmarkFolder: async (req, res) => {
    try {
      const { articleId, folder } = req.body;
      if (!articleId || !folder) {
        return res.status(400).json({ msg: "Article and folder are required." });
      }

      const preferences = await repairSavedArticles(await ensurePreferences(req.user._id));
      const article = preferences.savedArticles.find((item) => item.articleId === articleId);
      if (!article) {
        return res.status(404).json({ msg: "Saved article not found." });
      }

      article.folder = folder;
      if (!preferences.bookmarkFolders.includes(folder)) {
        preferences.bookmarkFolders.push(folder);
      }
      await preferences.save();

      res.json({
        msg: "Bookmark folder updated.",
        preferences,
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  hideArticle: async (req, res) => {
    try {
      const { articleId } = req.body;
      if (!articleId) {
        return res.status(400).json({ msg: "Article id is required." });
      }

      const preferences = await ensurePreferences(req.user._id);
      if (!preferences.hiddenArticleIds.includes(articleId)) {
        preferences.hiddenArticleIds.push(articleId);
      }
      preferences.savedArticles = preferences.savedArticles.filter(
        (item) => item.articleId !== articleId
      );
      await preferences.save();

      res.json({
        msg: "Article hidden.",
        preferences,
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  toggleSourceFollow: async (req, res) => {
    try {
      const source = String(req.body.source || "").trim();
      if (!source) {
        return res.status(400).json({ msg: "Source is required." });
      }

      const preferences = await ensurePreferences(req.user._id);
      const exists = preferences.followedSources.includes(source);
      preferences.followedSources = exists
        ? preferences.followedSources.filter((item) => item !== source)
        : [...preferences.followedSources, source];
      await preferences.save();

      res.json({
        msg: exists ? "Source unfollowed." : "Source followed.",
        preferences,
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  toggleSourceMute: async (req, res) => {
    try {
      const source = String(req.body.source || "").trim();
      if (!source) {
        return res.status(400).json({ msg: "Source is required." });
      }

      const preferences = await ensurePreferences(req.user._id);
      const exists = preferences.mutedSources.includes(source);
      preferences.mutedSources = exists
        ? preferences.mutedSources.filter((item) => item !== source)
        : [...preferences.mutedSources, source];
      await preferences.save();

      res.json({
        msg: exists ? "Source unmuted." : "Source muted.",
        preferences,
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  trackRead: async (req, res) => {
    try {
      const article = normalizeArticle(req.body);
      const preferences = await ensurePreferences(req.user._id);

      preferences.readingHistory = preferences.readingHistory.filter(
        (item) => item.articleId !== article.articleId
      );
      preferences.readingHistory.unshift({
        articleId: article.articleId,
        title: article.title,
        source: article.source,
        url: article.url,
        imageUrl: article.imageUrl,
        category: article.categories?.[0] || "general",
        readAt: new Date(),
      });
      preferences.readingHistory = preferences.readingHistory.slice(0, 30);
      await preferences.save();

      res.json({
        msg: "Reading history updated.",
        readingHistory: preferences.readingHistory,
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  getComments: async (req, res) => {
    try {
      const articleId = req.query.articleId;
      if (!articleId) {
        return res.status(400).json({ msg: "Article id is required." });
      }

      const comments = await NewsComment.find({ articleId })
        .sort("-createdAt")
        .populate("user", "username avatar fullname")
        .populate("likes", "username avatar fullname");

      res.json({
        comments,
        result: comments.length,
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  createComment: async (req, res) => {
    try {
      const {
        articleId,
        articleUrl,
        articleTitle,
        articleImage,
        content,
        reply,
        tag,
      } = req.body;
      if (!articleId || !content || !content.trim()) {
        return res.status(400).json({ msg: "Article and comment content are required." });
      }

      const comment = await NewsComment.create({
        articleId,
        articleUrl,
        articleTitle,
        articleImage,
        content: content.trim(),
        likes: [],
        reactions: [],
        reply: reply || null,
        tag: tag || null,
        user: req.user._id,
      });

      const populatedComment = await NewsComment.findById(comment._id)
        .populate("user", "username avatar fullname")
        .populate("likes", "username avatar fullname");

      res.json({
        msg: "Comment added.",
        comment: populatedComment,
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  toggleArticleLike: async (req, res) => {
    try {
      const { articleId, articleUrl, articleTitle, articleImage, categories } = req.body;
      if (!articleId) {
        return res.status(400).json({ msg: "Article id is required." });
      }

      let meta = await NewsArticleMeta.findOne({ articleId });
      if (!meta) {
        meta = await NewsArticleMeta.create({
          articleId,
          articleUrl,
          articleTitle,
          articleImage,
          likes: [],
          reactions: [],
        });
      }

      const liked = meta.likes.some((id) => id.toString() === req.user._id.toString());
      if (liked) {
        meta.likes = meta.likes.filter((id) => id.toString() !== req.user._id.toString());
      } else {
        meta.likes.push(req.user._id);
        const preferences = await ensurePreferences(req.user._id);
        touchLikedTopics(preferences, { categories });
        await preferences.save();
      }
      await meta.save();

      res.json({
        msg: liked ? "Article unliked." : "Article liked.",
        articleId,
        likes: meta.likes,
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  toggleArticleReaction: async (req, res) => {
    try {
      const { articleId, articleUrl, articleTitle, articleImage, emoji } = req.body;
      if (!articleId || !emoji) {
        return res.status(400).json({ msg: "Article and reaction are required." });
      }

      let meta = await NewsArticleMeta.findOne({ articleId });
      if (!meta) {
        meta = await NewsArticleMeta.create({
          articleId,
          articleUrl,
          articleTitle,
          articleImage,
          likes: [],
          reactions: [],
        });
      }

      const existing = meta.reactions.find(
        (item) => item.user.toString() === req.user._id.toString()
      );

      if (existing && existing.emoji === emoji) {
        meta.reactions = meta.reactions.filter(
          (item) => item.user.toString() !== req.user._id.toString()
        );
      } else if (existing) {
        existing.emoji = emoji;
      } else {
        meta.reactions.push({ user: req.user._id, emoji });
      }

      await meta.save();

      res.json({
        msg: "Reaction updated.",
        articleId,
        reactions: meta.reactions,
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  toggleCommentLike: async (req, res) => {
    try {
      const comment = await NewsComment.findById(req.params.id)
        .populate("user", "username avatar fullname")
        .populate("likes", "username avatar fullname");
      if (!comment) {
        return res.status(404).json({ msg: "Comment not found." });
      }

      const liked = comment.likes.some((id) => id._id.toString() === req.user._id.toString());
      if (liked) {
        comment.likes = comment.likes.filter((id) => id._id.toString() !== req.user._id.toString());
      } else {
        comment.likes.push(req.user._id);
      }
      await comment.save();

      const populatedComment = await NewsComment.findById(comment._id)
        .populate("user", "username avatar fullname")
        .populate("likes", "username avatar fullname");

      res.json({
        msg: liked ? "Comment unliked." : "Comment liked.",
        comment: populatedComment,
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  toggleCommentReaction: async (req, res) => {
    try {
      const { emoji } = req.body;
      const comment = await NewsComment.findById(req.params.id)
        .populate("user", "username avatar fullname")
        .populate("likes", "username avatar fullname");

      if (!comment || !emoji) {
        return res.status(400).json({ msg: "Comment and reaction are required." });
      }

      const existing = comment.reactions.find(
        (item) => item.user.toString() === req.user._id.toString()
      );
      if (existing && existing.emoji === emoji) {
        comment.reactions = comment.reactions.filter(
          (item) => item.user.toString() !== req.user._id.toString()
        );
      } else if (existing) {
        existing.emoji = emoji;
      } else {
        comment.reactions.push({ user: req.user._id, emoji });
      }

      await comment.save();

      const populatedComment = await NewsComment.findById(comment._id)
        .populate("user", "username avatar fullname")
        .populate("likes", "username avatar fullname");

      res.json({
        msg: "Comment reaction updated.",
        comment: populatedComment,
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  reportComment: async (req, res) => {
    try {
      const comment = await NewsComment.findById(req.params.id);
      if (!comment) {
        return res.status(404).json({ msg: "Comment not found." });
      }

      let meta = await NewsArticleMeta.findOne({ articleId: comment.articleId });
      if (!meta) {
        meta = await NewsArticleMeta.create({
          articleId: comment.articleId,
          articleUrl: comment.articleUrl,
          articleTitle: comment.articleTitle,
          articleImage: comment.articleImage,
          likes: [],
          reactions: [],
          reports: [],
        });
      }

      if (!meta.reports.some((id) => id.toString() === req.user._id.toString())) {
        meta.reports.push(req.user._id);
        meta.factCheckStatus = "under_review";
        await meta.save();
      }

      res.json({ msg: "Comment reported for review." });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  shareAsPost: async (req, res) => {
    try {
      const article = normalizeArticle(req.body.article || req.body);
      const mode = req.body.mode || "share";
      if (!article.articleId || !article.title) {
        return res.status(400).json({ msg: "Article details are required." });
      }

      const post = buildPostPayload(article, req.user, mode);
      await post.save();

      const newPost = await Posts.findById(post._id)
        .populate("user likes", "avatar username fullname followers")
        .populate({
          path: "comments",
          populate: {
            path: "user likes ",
            select: "-password",
          },
        });

      res.json({
        msg: mode === "discuss" ? "Discussion post created." : "News shared as post.",
        newPost,
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },
};

module.exports = newsCtrl;
