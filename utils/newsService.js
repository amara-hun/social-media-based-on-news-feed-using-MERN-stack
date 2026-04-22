const https = require("https");
const NewsCache = require("../models/newsCacheModel");

const THENEWS_BASE_URL = "https://api.thenewsapi.com/v1/news/top";
const GNEWS_BASE_URL = "https://gnews.io/api/v4/top-headlines";
const NEWSAPI_BASE_URL = "https://newsapi.org/v2/everything";
const MEDIASTACK_BASE_URL = "https://api.mediastack.com/v1/news";

const mapCategories = (categories = []) =>
  categories
    .map((item) => item.toLowerCase().trim())
    .filter(Boolean)
    .join(",");

const categoryMap = {
  tech: {
    thenewsapi: "tech",
    gnews: "technology",
    newsapi: "technology",
  },
  business: {
    thenewsapi: "business",
    gnews: "business",
    newsapi: "business",
  },
  entertainment: {
    thenewsapi: "entertainment",
    gnews: "entertainment",
    newsapi: "entertainment",
  },
  sports: {
    thenewsapi: "sports",
    gnews: "sports",
    newsapi: "sports",
  },
  politics: {
    thenewsapi: "politics",
    gnews: "world",
    newsapi: "general",
  },
  science: {
    thenewsapi: "science",
    gnews: "science",
    newsapi: "science",
  },
  health: {
    thenewsapi: "health",
    gnews: "health",
    newsapi: "health",
    mediastack: "health",
  },
  general: {
    thenewsapi: "general",
    gnews: "world",
    newsapi: "general",
    mediastack: "general",
  },
};

const mapProviderCategories = (categories = [], provider) =>
  categories
    .map((item) => categoryMap[item]?.[provider] || categoryMap.general?.[provider] || "general")
    .filter(Boolean);

const requestJson = (url, options = {}) =>
  new Promise((resolve, reject) => {
    https
      .get(url, options, (res) => {
        let data = "";

        res.on("data", (chunk) => {
          data += chunk;
        });

        res.on("end", () => {
          try {
            const parsed = JSON.parse(data || "{}");
            if (res.statusCode >= 400) {
              const providerMessage =
                parsed?.error?.message ||
                parsed?.message ||
                parsed?.error ||
                "Failed to fetch news.";

              const error = new Error(providerMessage);
              error.statusCode = res.statusCode;
              return reject(
                error
              );
            }

            resolve(parsed);
          } catch (error) {
            reject(error);
          }
        });
      })
      .on("error", reject);
  });

const containsIndicScript = (value = "") =>
  /[\u0900-\u097F\u0980-\u09FF\u0A00-\u0A7F\u0A80-\u0AFF\u0B00-\u0B7F\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F]/.test(
    value
  );

const filterEnglishArticles = (articles = []) =>
  articles.filter((article) => {
    const text = `${article.title || ""} ${article.snippet || ""} ${article.description || ""}`;
    return !containsIndicScript(text);
  });

const CATEGORY_KEYWORDS = {
  politics: ["election", "parliament", "minister", "government", "policy", "senate", "congress"],
  tech: ["technology", "tech", "software", "ai", "startup", "app", "chip", "internet", "cyber"],
  business: ["business", "market", "stock", "finance", "economy", "trade", "company", "bank"],
  sports: ["sports", "match", "tournament", "cricket", "football", "tennis", "fifa", "ipl", "athlete"],
  health: ["health", "medical", "hospital", "disease", "vaccine", "doctor", "wellness", "virus"],
  science: ["science", "space", "nasa", "research", "scientist", "physics", "biology", "chemistry", "study"],
  entertainment: ["movie", "film", "music", "celebrity", "actor", "actress", "show", "entertainment"],
};

const inferCategoriesFromText = (article = {}) => {
  const text = `${article.title || ""} ${article.snippet || ""} ${article.description || ""}`.toLowerCase();

  return Object.entries(CATEGORY_KEYWORDS)
    .filter(([, keywords]) => keywords.some((keyword) => text.includes(keyword)))
    .map(([category]) => category);
};

const withMergedCategories = (article = {}, categories = []) => ({
  ...article,
  categories: [...new Set([...(article.categories || []), ...categories, ...inferCategoriesFromText(article)].filter(Boolean))],
});

const normalizeArticle = (article) => ({
  articleId: article.articleId || article.uuid || article.url || "",
  uuid: article.uuid || "",
  title: article.title || "",
  snippet: article.snippet || article.description || "",
  description: article.description || article.snippet || "",
  url: article.url || "",
  imageUrl: article.image_url || article.imageUrl || "",
  source: article.source || article.source_name || article.sourceName || "",
  provider: article.provider || "",
  publishedAt: article.published_at || article.publishedAt || "",
  categories: article.categories || [],
  folder: article.folder || "Saved",
});

const getArticleDedupeKey = (article = {}) => {
  const normalizedUrl = String(article.url || article.articleId || "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/[?#].*$/, "")
    .replace(/\/$/, "");

  if (normalizedUrl) {
    return normalizedUrl;
  }

  const normalizedTitle = String(article.title || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
  const normalizedSource = String(article.source || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

  return `${normalizedTitle}:${normalizedSource}`;
};

const dedupeArticles = (articles = []) => {
  const merged = new Map();

  articles.forEach((article) => {
    const key = getArticleDedupeKey(article);

    if (!key) return;

    const existing = merged.get(key);
    if (!existing) {
      merged.set(key, {
        ...article,
        categories: [...new Set((article.categories || []).filter(Boolean))],
        providers: article.provider ? [article.provider] : [],
      });
      return;
    }

    merged.set(key, {
      ...existing,
      ...article,
      categories: [...new Set([...(existing.categories || []), ...(article.categories || [])].filter(Boolean))],
      providers: [...new Set([...(existing.providers || []), ...(article.providers || []), article.provider].filter(Boolean))],
      provider: [...new Set([...(existing.providers || []), ...(article.providers || []), article.provider].filter(Boolean))].join(", "),
    });
  });

  return [...merged.values()];
};

const getCacheDateKey = () => new Date().toISOString().slice(0, 10);

const normalizeCacheCategories = (categories = []) => [...categories].filter(Boolean).sort();

const buildCacheQuery = ({ provider, categories = [], locale = "in", feedType = "category" }) => ({
  provider,
  locale,
  feedType,
  categories: normalizeCacheCategories(categories),
  cacheDate: getCacheDateKey(),
});

const getStoredArticleKeys = (entries = []) =>
  new Set(
    entries.flatMap((entry) =>
      (entry.articles || [])
        .map((article) => getArticleDedupeKey(article))
        .filter(Boolean)
    )
  );

const writeCacheEntry = async ({
  provider,
  categories,
  locale,
  feedType,
  articles = [],
  availableCount = 0,
}) => {
  const cacheQuery = buildCacheQuery({ provider, categories, locale, feedType });
  const [existingEntry, siblingEntries] = await Promise.all([
    NewsCache.findOne(cacheQuery).select("articles"),
    NewsCache.find({
      cacheDate: cacheQuery.cacheDate,
      locale: cacheQuery.locale,
      provider: { $ne: provider },
    }).select("articles"),
  ]);

  const siblingArticleKeys = getStoredArticleKeys(siblingEntries);
  const normalizedArticles = sortArticlesByPublishedAt(
    dedupeArticles([...(existingEntry?.articles || []), ...articles]).filter((article) => {
      const articleKey = getArticleDedupeKey(article);
      return !articleKey || !siblingArticleKeys.has(articleKey);
    })
  );

  if (normalizedArticles.length === 0) {
    await NewsCache.deleteOne(cacheQuery);
    return;
  }

  await NewsCache.findOneAndUpdate(
    cacheQuery,
    {
      $set: {
        articles: normalizedArticles,
        availableCount: Math.max(Number(availableCount) || 0, normalizedArticles.length),
        cachedAt: new Date(),
      },
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    }
  );
};

const readCacheEntry = async ({ provider, categories, locale, feedType }) => {
  const entry = await NewsCache.findOne(
    buildCacheQuery({ provider, categories, locale, feedType })
  ).select("articles cacheDate cachedAt");

  return entry
    ? {
        articles: entry.articles || [],
        cacheDate: entry.cacheDate,
        cachedAt: entry.cachedAt,
      }
    : null;
};

const readLatestCacheEntry = async ({ provider, categories, locale, feedType }) => {
  const entry = await NewsCache.findOne({
    provider,
    locale,
    feedType,
    categories: normalizeCacheCategories(categories),
  })
    .sort({ cacheDate: -1, cachedAt: -1 })
    .select("articles cacheDate cachedAt");

  return entry
    ? {
        articles: entry.articles || [],
        cacheDate: entry.cacheDate,
        cachedAt: entry.cachedAt,
      }
    : null;
};

const readLatestProviderCacheEntry = async ({ provider, locale }) => {
  const entry = await NewsCache.findOne({
    provider,
    locale,
  })
    .sort({ cacheDate: -1, cachedAt: -1 })
    .select("articles cacheDate cachedAt categories feedType");

  return entry
    ? {
        articles: entry.articles || [],
        cacheDate: entry.cacheDate,
        cachedAt: entry.cachedAt,
        categories: entry.categories || [],
        feedType: entry.feedType || "category",
      }
    : null;
};

const articleMatchesAnyCategory = (article = {}, categories = []) => {
  if (!Array.isArray(categories) || categories.length === 0) return true;

  const normalizedCategories = categories.map((category) => String(category).toLowerCase());
  const articleCategories = [
    ...(article.categories || []),
    article.topic,
    ...inferCategoriesFromText(article),
  ]
    .filter(Boolean)
    .map((category) => String(category).toLowerCase());

  return normalizedCategories.some((category) => articleCategories.includes(category));
};

const getNewsCacheSummary = async () => {
  const cacheDate = getCacheDateKey();
  const entries = await NewsCache.find({ cacheDate }).select(
    "provider categories feedType cachedAt articles availableCount"
  );

  const summary = {};

  entries.forEach((entry) => {
    if (!summary[entry.provider]) {
      summary[entry.provider] = {
        provider: entry.provider,
        articleCount: 0,
        cacheEntries: 0,
        availableCount: 0,
        categories: new Set(),
        feedTypes: new Set(),
        lastCachedAt: entry.cachedAt,
      };
    }

    summary[entry.provider].articleCount += Array.isArray(entry.articles) ? entry.articles.length : 0;
    summary[entry.provider].cacheEntries += 1;
    summary[entry.provider].availableCount = Math.max(
      summary[entry.provider].availableCount,
      Number(entry.availableCount) || 0
    );
    (entry.categories || []).forEach((category) => summary[entry.provider].categories.add(category));
    summary[entry.provider].feedTypes.add(entry.feedType);
    if (entry.cachedAt > summary[entry.provider].lastCachedAt) {
      summary[entry.provider].lastCachedAt = entry.cachedAt;
    }
  });

  return Object.values(summary).map((item) => ({
    provider: item.provider,
    articleCount: item.articleCount,
    availableCount: item.availableCount,
    cacheEntries: item.cacheEntries,
    categories: [...item.categories],
    feedTypes: [...item.feedTypes],
    lastCachedAt: item.lastCachedAt,
  }));
};

const isUsageLimitError = (error) => {
  const message = String(error?.message || "").toLowerCase();
  return (
    error?.statusCode === 402 ||
    error?.statusCode === 429 ||
    message.includes("usage limit") ||
    message.includes("rate limit") ||
    message.includes("quota") ||
    message.includes("too many requests")
  );
};

const summarizeProviderErrors = (messages = []) => {
  if (messages.length === 0) {
    return "Failed to fetch news from all providers.";
  }

  const lowered = messages.join(" ").toLowerCase();
  if (
    lowered.includes("usage limit") ||
    lowered.includes("rate limit") ||
    lowered.includes("quota") ||
    lowered.includes("too many requests") ||
    lowered.includes("payment required")
  ) {
    return "All configured news providers are temporarily unavailable due to quota or rate limits.";
  }

  return `News providers unavailable: ${messages.slice(0, 3).join(" | ")}`;
};

const withDailyCacheFallback = async ({ provider, categories, locale, feedType, fetcher }) => {
  try {
    const result = await fetcher();
    await writeCacheEntry({
      provider,
      categories,
      locale,
      feedType,
      articles: result.articles,
      availableCount: result.meta?.total || result.articles.length,
    });

    return {
      ...result,
      fromCache: false,
    };
  } catch (error) {
    const sameDayCache = await readCacheEntry({ provider, categories, locale, feedType });
    if (sameDayCache?.articles?.length > 0 && isUsageLimitError(error)) {
      return {
        provider,
        articles: sameDayCache.articles,
        meta: {
          cached: true,
          cacheDate: sameDayCache.cacheDate,
          cachedAt: sameDayCache.cachedAt,
          fallbackReason: error.message,
        },
        fromCache: true,
      };
    }

    const latestCache = await readLatestCacheEntry({ provider, categories, locale, feedType });
    if (latestCache?.articles?.length > 0 && isUsageLimitError(error)) {
      return {
        provider,
        articles: latestCache.articles,
        meta: {
          cached: true,
          staleCache: true,
          cacheDate: latestCache.cacheDate,
          cachedAt: latestCache.cachedAt,
          fallbackReason: error.message,
        },
        fromCache: true,
      };
    }

    const latestProviderCache = await readLatestProviderCacheEntry({ provider, locale });
    if (latestProviderCache?.articles?.length > 0 && isUsageLimitError(error)) {
      const categoryScopedArticles = (latestProviderCache.articles || []).filter((article) =>
        articleMatchesAnyCategory(article, categories)
      );

      if (categoryScopedArticles.length === 0) {
        throw error;
      }

      return {
        provider,
        articles: categoryScopedArticles,
        meta: {
          cached: true,
          broadCache: true,
          cacheDate: latestProviderCache.cacheDate,
          cachedAt: latestProviderCache.cachedAt,
          cacheCategories: latestProviderCache.categories,
          cacheFeedType: latestProviderCache.feedType,
          fallbackReason: error.message,
        },
        fromCache: true,
      };
    }

    throw error;
  }
};

const sortArticlesByPublishedAt = (articles = []) =>
  [...articles].sort((a, b) => {
    const aTime = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
    const bTime = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
    return bTime - aTime;
  });

const normalizeGNewsArticle = (article, categories = []) => ({
  articleId: article.url,
  uuid: article.url,
  title: article.title || "",
  snippet: article.description || "",
  description: article.description || "",
  url: article.url || "",
  imageUrl: article.image || "",
  source: article.source?.name || "",
  publishedAt: article.publishedAt || "",
  categories,
});

const normalizeNewsApiArticle = (article, categories = []) => ({
  articleId: article.url,
  uuid: article.url,
  title: article.title || "",
  snippet: article.description || "",
  description: article.description || "",
  url: article.url || "",
  imageUrl: article.urlToImage || "",
  source: article.source?.name || "",
  publishedAt: article.publishedAt || "",
  categories,
});

const normalizeMediastackArticle = (article) => ({
  articleId: article.url,
  uuid: article.url,
  title: article.title || "",
  snippet: article.description || "",
  description: article.description || "",
  url: article.url || "",
  imageUrl: article.image || "",
  source: article.source || "",
  publishedAt: article.published_at || "",
  categories: article.category ? [article.category] : [],
});

const fetchFromTheNewsApi = async ({ token, categories, page, limit, locale }) => {
  const params = new URLSearchParams({
    api_token: token,
    locale,
    language: process.env.THENEWS_API_LANGUAGE || "en",
    page: String(page),
    limit: String(limit),
  });

  const categoryString = mapCategories(mapProviderCategories(categories, "thenewsapi"));
  if (categoryString) {
    params.set("categories", categoryString);
  }

  const response = await requestJson(`${THENEWS_BASE_URL}?${params.toString()}`);
  const articles = filterEnglishArticles(
    Array.isArray(response.data)
      ? response.data.map((article) => withMergedCategories(normalizeArticle(article)))
      : []
  );

  return {
    provider: "TheNewsAPI",
    articles,
    meta: response.meta || {},
  };
};

const fetchFromGNews = async ({ token, categories, page, limit, locale }) => {
  const mappedCategories = mapProviderCategories(categories, "gnews");
  const requestCategoryPairs =
    categories.length > 0
      ? categories.map((category) => ({
          appCategory: category,
          providerCategory: categoryMap[category]?.gnews || "world",
        }))
      : [{ appCategory: "general", providerCategory: "" }];

  const responses = await Promise.all(
    requestCategoryPairs.map(async ({ appCategory, providerCategory }) => {
      const params = new URLSearchParams({
        apikey: token,
        country: locale,
        lang: process.env.GNEWS_API_LANGUAGE || "en",
        max: String(Math.min(limit, 10)),
        page: String(page),
      });

      if (providerCategory) {
        params.set("category", providerCategory);
      }

      const response = await requestJson(`${GNEWS_BASE_URL}?${params.toString()}`);
      const articleCategories = appCategory ? [appCategory] : [];
      return Array.isArray(response.articles)
        ? response.articles.map((article) =>
            withMergedCategories(normalizeGNewsArticle(article, articleCategories), articleCategories)
          )
        : [];
    })
  );

  const articles = filterEnglishArticles(dedupeArticles(responses.flat()));

  return {
    provider: "GNews",
    articles,
    meta: {
      total: articles.length,
    },
  };
};

const fetchFromNewsApi = async ({ token, categories, page, limit, locale }) => {
  const keywordMap = {
    politics: "current affairs",
    general: "current affairs",
    business: "business",
    tech: "technology",
    sports: "sports",
    health: "health",
    science: "science",
    entertainment: "entertainment",
  };
  const requestCategories = categories.length > 0 ? [...new Set(categories)] : ["general"];
  const responses = await Promise.all(
    requestCategories.map(async (category) => {
      const keyword = keywordMap[category] || "current affairs";
      const params = new URLSearchParams({
        apiKey: token,
        q: `India ${keyword}`,
        language: "en",
        sortBy: "publishedAt",
        pageSize: String(Math.min(limit, 100)),
        page: String(page),
      });

      const response = await requestJson(`${NEWSAPI_BASE_URL}?${params.toString()}`, {
        headers: {
          "User-Agent": process.env.NEWS_API_USER_AGENT || "SocialHub/1.0",
        },
      });

      const articleCategories = category ? [category] : [];
      return Array.isArray(response.articles)
        ? response.articles.map((article) =>
            withMergedCategories(normalizeNewsApiArticle(article, articleCategories), articleCategories)
          )
        : [];
    })
  );

  const articles = filterEnglishArticles(dedupeArticles(responses.flat()));

  return {
    provider: "NewsAPI",
    articles,
    meta: {
      total: articles.length,
    },
  };
};

const fetchFromMediastack = async ({ token, categories, page, limit, locale }) => {
  const mappedCategories = mapProviderCategories(categories, "mediastack");
  const keywordMap = {
    politics: "India current affairs",
    business: "India business",
    tech: "India technology",
    sports: "India sports",
    health: "India health",
    science: "India science",
    entertainment: "India entertainment",
    general: "India current affairs",
  };
  const requestCategoryPairs =
    categories.length > 0
      ? categories.map((category) => ({
          appCategory: category,
          providerCategory: categoryMap[category]?.mediastack || "",
        }))
      : [{ appCategory: "general", providerCategory: "" }];

  const responses = await Promise.all(
    requestCategoryPairs.map(async ({ appCategory, providerCategory }) => {
      const sourceCategory = appCategory || "general";
      const keyword = keywordMap[sourceCategory] || "India current affairs";
      const params = new URLSearchParams({
        access_key: token,
        countries: locale,
        languages: "en",
        keywords: keyword,
        sort: "published_desc",
        limit: String(Math.min(limit, 25)),
        offset: String((page - 1) * Math.min(limit, 25)),
      });

      if (providerCategory) {
        params.set("categories", providerCategory);
      }

      const response = await requestJson(`${MEDIASTACK_BASE_URL}?${params.toString()}`);
      return Array.isArray(response.data)
        ? response.data.map((article) => {
            const normalizedArticle = withMergedCategories(normalizeMediastackArticle(article));
            return {
              ...normalizedArticle,
              categories: [...new Set([...(appCategory ? [appCategory] : []), ...(normalizedArticle.categories || [])])],
            };
          })
        : [];
    })
  );

  const articles = filterEnglishArticles(dedupeArticles(responses.flat()));

  return {
    provider: "Mediastack",
    articles,
    meta: {
      total: articles.length,
    },
  };
};

const fetchTopNews = async ({
  token,
  categories = [],
  page = 1,
  limit = 6,
  locale = "in",
  includeGeneral = false,
}) => {
  const effectivePage = Math.max(Number(page) || 1, 1);
  const effectiveLimit = Math.max(Number(limit) || 6, 1);
  const normalizedCategories = categories.filter(Boolean);
  const isSingleCategoryRequest = normalizedCategories.length === 1 && !includeGeneral;
  const providerLimit = isSingleCategoryRequest
    ? Math.min(Math.max(Math.ceil(effectiveLimit / 2), 15), 25)
    : Math.min(Math.max(Math.ceil(effectiveLimit / 2), 12), 25);
  const requestSets = [normalizedCategories];

  if (includeGeneral && !normalizedCategories.includes("general")) {
    requestSets.push(["general"]);
  }

  const providerRequests = requestSets.flatMap((requestCategories, requestIndex) => [
    {
      provider: "TheNewsAPI",
      feedType: requestIndex === 0 ? "category" : "general",
      run: () =>
        withDailyCacheFallback({
          provider: "TheNewsAPI",
          categories: requestCategories,
          locale,
          feedType: requestIndex === 0 ? "category" : "general",
          fetcher: () =>
            fetchFromTheNewsApi({
              token,
              categories: requestCategories,
              page: 1,
              limit: providerLimit,
              locale,
            }),
        }).then((result) => ({
          ...result,
          feedType: requestIndex === 0 ? "category" : "general",
        })),
    },
    {
      provider: "GNews",
      feedType: requestIndex === 0 ? "category" : "general",
      run: () =>
        withDailyCacheFallback({
          provider: "GNews",
          categories: requestCategories,
          locale,
          feedType: requestIndex === 0 ? "category" : "general",
          fetcher: () =>
            fetchFromGNews({
              token: process.env.GNEWS_API_TOKEN,
              categories: requestCategories,
              page: 1,
              limit: providerLimit,
              locale,
            }),
        }).then((result) => ({
          ...result,
          feedType: requestIndex === 0 ? "category" : "general",
        })),
    },
    {
      provider: "NewsAPI",
      feedType: requestIndex === 0 ? "category" : "general",
      run: () =>
        withDailyCacheFallback({
          provider: "NewsAPI",
          categories: requestCategories,
          locale,
          feedType: requestIndex === 0 ? "category" : "general",
          fetcher: () =>
            fetchFromNewsApi({
              token: process.env.NEWSAPI_API_KEY,
              categories: requestCategories,
              page: 1,
              limit: providerLimit,
              locale,
            }),
        }).then((result) => ({
          ...result,
          feedType: requestIndex === 0 ? "category" : "general",
        })),
    },
    {
      provider: "Mediastack",
      feedType: requestIndex === 0 ? "category" : "general",
      run: () =>
        withDailyCacheFallback({
          provider: "Mediastack",
          categories: requestCategories,
          locale,
          feedType: requestIndex === 0 ? "category" : "general",
          fetcher: () =>
            fetchFromMediastack({
              token: process.env.MEDIASTACK_API_KEY,
              categories: requestCategories,
              page: 1,
              limit: providerLimit,
              locale,
            }),
        }).then((result) => ({
          ...result,
          feedType: requestIndex === 0 ? "category" : "general",
        })),
    },
  ]);

  const results = await Promise.allSettled(providerRequests.map((provider) => provider.run()));
  const successfulResults = results
    .filter((result) => result.status === "fulfilled")
    .map((result) => result.value);

  const mergedArticles = sortArticlesByPublishedAt(
    dedupeArticles(
      successfulResults.flatMap((result) =>
        result.articles.map((article) => ({
          ...article,
          provider: result.provider,
          feedType: result.feedType,
        }))
      )
    )
  );

  if (mergedArticles.length > 0) {
    const scopedArticles =
      normalizedCategories.length > 0 && !includeGeneral
        ? mergedArticles.filter((article) => articleMatchesAnyCategory(article, normalizedCategories))
        : mergedArticles;

    return {
      provider: successfulResults.map((result) => result.provider).join(", "),
      articles: scopedArticles,
      totalAvailable: scopedArticles.length,
      hasMore: effectivePage * effectiveLimit < scopedArticles.length,
    };
  }

  const errors = results
    .map((result, index) => {
      if (result.status !== "rejected") return null;
      const providerName = providerRequests[index]?.provider || "Provider";
      return `${providerName}: ${result.reason?.message || "Failed to fetch news."}`;
    })
    .filter(Boolean);

  const error = new Error(summarizeProviderErrors(errors));
  error.statusCode = 503;
  throw error;
};

module.exports = {
  fetchTopNews,
  getNewsCacheSummary,
  normalizeArticle,
};
