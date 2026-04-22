import { NEWS_TYPES } from "../actions/newsAction";

const initialState = {
  articles: [],
  savedArticles: [],
  hiddenArticleIds: [],
  interests: [],
  bookmarkFolders: ["Saved", "Current Affairs", "Deep Dive"],
  followedSources: [],
  mutedSources: [],
  likedTopics: [],
  readingHistory: [],
  trendingTopics: [],
  providerSummary: [],
  providerSummaryDate: "",
  topic: "",
  tab: "for_you",
  page: 1,
  result: 0,
  hasMore: true,
  loading: false,
  error: "",
  activeRequestId: "",
  comments: {},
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

const getVisibleSavedArticles = (savedArticles = [], hiddenArticleIds = [], mutedSources = []) =>
  savedArticles.filter(
    (article) =>
      isRenderableSavedArticle(article) &&
      !hiddenArticleIds.includes(article.articleId) &&
      !mutedSources.includes(article.source)
  );

const mergePreferences = (state, payload) => {
  const hiddenArticleIds = payload.hiddenArticleIds || state.hiddenArticleIds;
  const savedArticles = payload.savedArticles || state.savedArticles;
  const mutedSources = payload.mutedSources || state.mutedSources;
  const nextArticles =
    state.tab === "saved"
      ? getVisibleSavedArticles(savedArticles, hiddenArticleIds, mutedSources)
      : state.articles.filter((article) => !hiddenArticleIds.includes(article.articleId));

  return {
    ...state,
    articles: nextArticles,
    savedArticles,
    hiddenArticleIds,
    interests: payload.interests || state.interests,
    bookmarkFolders: payload.bookmarkFolders || state.bookmarkFolders,
    followedSources: payload.followedSources || state.followedSources,
    mutedSources,
    likedTopics: payload.likedTopics || state.likedTopics,
    readingHistory: payload.readingHistory || state.readingHistory,
    ...(state.tab === "saved"
      ? {
          result: getVisibleSavedArticles(savedArticles, hiddenArticleIds, mutedSources).length,
          hasMore: false,
          page: 1,
          error: "",
        }
      : {}),
  };
};

const newsReducer = (state = initialState, action) => {
  switch (action.type) {
    case NEWS_TYPES.LOADING_NEWS:
      if (typeof action.payload === "object" && action.payload.requestId !== state.activeRequestId) {
        return state;
      }

      return {
        ...state,
        loading: typeof action.payload === "boolean" ? action.payload : action.payload.loading,
        ...(typeof action.payload === "object" && !action.payload.loading
          ? { activeRequestId: "" }
          : {}),
      };

    case NEWS_TYPES.SET_ACTIVE_NEWS_REQUEST:
      return {
        ...state,
        activeRequestId: action.payload,
      };

    case NEWS_TYPES.SET_NEWS_INTERESTS:
      return {
        ...state,
        interests: action.payload,
        page: 1,
        hasMore: true,
      };

    case NEWS_TYPES.NEWS_ERROR:
      if (typeof action.payload === "object" && action.payload.requestId !== state.activeRequestId) {
        return state;
      }

      return {
        ...state,
        error: typeof action.payload === "string" ? action.payload : action.payload.message,
        ...((typeof action.payload === "string" ? action.payload : action.payload.message)
          ? { articles: [], hasMore: false, activeRequestId: "" }
          : {}),
      };

    case NEWS_TYPES.GET_NEWS_PREFERENCES:
      return mergePreferences(state, action.payload);

    case NEWS_TYPES.GET_NEWS_PROVIDER_SUMMARY:
      return {
        ...state,
        providerSummary: action.payload.providers,
        providerSummaryDate: action.payload.date,
      };

    case NEWS_TYPES.SET_NEWS_TAB:
      return {
        ...state,
        tab: action.payload,
        articles:
          action.payload === "saved"
            ? getVisibleSavedArticles(
                state.savedArticles,
                state.hiddenArticleIds,
                state.mutedSources
              )
            : state.articles,
        page: 1,
        hasMore: action.payload === "saved" ? false : true,
        ...(action.payload === "saved"
          ? {
              result: getVisibleSavedArticles(
                state.savedArticles,
                state.hiddenArticleIds,
                state.mutedSources
              ).length,
              error: "",
            }
          : {}),
      };

    case NEWS_TYPES.SET_NEWS_TOPIC:
      return {
        ...state,
        topic: action.payload,
        page: 1,
        hasMore: true,
      };

    case NEWS_TYPES.GET_NEWS_FEED:
      if (action.payload.requestId !== state.activeRequestId) {
        return state;
      }

      return {
        ...mergePreferences(state, action.payload.preferences || {}),
        articles: action.payload.append
          ? [...state.articles, ...action.payload.articles]
          : action.payload.articles,
        result: action.payload.result,
        page: action.payload.page,
        hasMore: action.payload.hasMore,
        error: "",
        trendingTopics: action.payload.trendingTopics || state.trendingTopics,
        readingHistory: action.payload.readingHistory || state.readingHistory,
      };

    case NEWS_TYPES.GET_NEWS_COMMENTS:
      return {
        ...state,
        comments: {
          ...state.comments,
          [action.payload.articleId]: action.payload.comments,
        },
      };

    case NEWS_TYPES.ADD_NEWS_COMMENT:
      return {
        ...state,
        comments: {
          ...state.comments,
          [action.payload.articleId]: [
            action.payload.comment,
            ...(state.comments[action.payload.articleId] || []),
          ],
        },
      };

    case NEWS_TYPES.UPDATE_NEWS_COMMENT:
      return {
        ...state,
        comments: {
          ...state.comments,
          [action.payload.articleId]: (state.comments[action.payload.articleId] || []).map(
            (item) => (item._id === action.payload.comment._id ? action.payload.comment : item)
          ),
        },
      };

    case NEWS_TYPES.UPDATE_NEWS_ARTICLE_LIKES:
      return {
        ...state,
        articles: state.articles.map((article) =>
          article.articleId === action.payload.articleId
            ? { ...article, likes: action.payload.likes }
            : article
        ),
        savedArticles: state.savedArticles.map((article) =>
          article.articleId === action.payload.articleId
            ? { ...article, likes: action.payload.likes }
            : article
        ),
      };

    case NEWS_TYPES.UPDATE_NEWS_ARTICLE_REACTIONS:
      return {
        ...state,
        articles: state.articles.map((article) =>
          article.articleId === action.payload.articleId
            ? { ...article, reactions: action.payload.reactions }
            : article
        ),
        savedArticles: state.savedArticles.map((article) =>
          article.articleId === action.payload.articleId
            ? { ...article, reactions: action.payload.reactions }
            : article
        ),
      };

    default:
      return state;
  }
};

export default newsReducer;
