import { GLOBALTYPES } from "./globalTypes";
import { POST_TYPES } from "./postAction";
import { getDataAPI, patchDataAPI, postDataAPI } from "../../utils/fetchData";

const NEWS_PAGE_SIZE = 30;

export const NEWS_TYPES = {
  LOADING_NEWS: "LOADING_NEWS",
  GET_NEWS_FEED: "GET_NEWS_FEED",
  GET_NEWS_PREFERENCES: "GET_NEWS_PREFERENCES",
  GET_NEWS_PROVIDER_SUMMARY: "GET_NEWS_PROVIDER_SUMMARY",
  SET_NEWS_INTERESTS: "SET_NEWS_INTERESTS",
  SET_ACTIVE_NEWS_REQUEST: "SET_ACTIVE_NEWS_REQUEST",
  SET_NEWS_TAB: "SET_NEWS_TAB",
  SET_NEWS_TOPIC: "SET_NEWS_TOPIC",
  GET_NEWS_COMMENTS: "GET_NEWS_COMMENTS",
  ADD_NEWS_COMMENT: "ADD_NEWS_COMMENT",
  UPDATE_NEWS_COMMENT: "UPDATE_NEWS_COMMENT",
  UPDATE_NEWS_ARTICLE_LIKES: "UPDATE_NEWS_ARTICLE_LIKES",
  UPDATE_NEWS_ARTICLE_REACTIONS: "UPDATE_NEWS_ARTICLE_REACTIONS",
  SET_NEWS_FOLDER: "SET_NEWS_FOLDER",
  NEWS_ERROR: "NEWS_ERROR",
};

const getErrorMessage = (err) =>
  err?.response?.data?.msg || err?.message || "Something went wrong.";

export const NEWS_TOPICS = [
  "politics",
  "tech",
  "business",
  "sports",
  "health",
  "science",
  "entertainment",
];

export const NEWS_REACTIONS = ["👍", "🔥", "👏", "😮", "💡"];

export const setNewsTab = (tab) => ({
  type: NEWS_TYPES.SET_NEWS_TAB,
  payload: tab,
});

export const setNewsTopic = (topic) => ({
  type: NEWS_TYPES.SET_NEWS_TOPIC,
  payload: topic,
});

export const getNewsPreferences = (token) => async (dispatch) => {
  try {
    const res = await getDataAPI("news/preferences", token);
    dispatch({
      type: NEWS_TYPES.GET_NEWS_PREFERENCES,
      payload: res.data.preferences,
    });
  } catch (err) {
    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { error: getErrorMessage(err) },
    });
  }
};

export const updateNewsPreferences =
  ({ token, interests }) =>
  async (dispatch) => {
    dispatch({
      type: NEWS_TYPES.SET_NEWS_INTERESTS,
      payload: interests,
    });

    try {
      const res = await patchDataAPI("news/preferences", { interests }, token);
      dispatch({
        type: NEWS_TYPES.GET_NEWS_PREFERENCES,
        payload: res.data.preferences,
      });
    } catch (err) {
      dispatch(getNewsPreferences(token));
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: getErrorMessage(err) },
      });
    }
  };

export const getNewsProviderSummary = (token) => async (dispatch) => {
  try {
    const res = await getDataAPI("news/providers", token);
    dispatch({
      type: NEWS_TYPES.GET_NEWS_PROVIDER_SUMMARY,
      payload: {
        date: res.data.date,
        providers: res.data.providers || [],
      },
    });
  } catch (err) {
    // Keep provider diagnostics non-blocking for the main feed UI.
  }
};

export const getNewsFeed =
  ({ token, tab, topic, interests = [], page = 1, append = false }) =>
  async (dispatch) => {
    const requestId = `${tab}:${topic}:${page}:${Date.now()}`;

    try {
      dispatch({ type: NEWS_TYPES.SET_ACTIVE_NEWS_REQUEST, payload: requestId });
      dispatch({ type: NEWS_TYPES.LOADING_NEWS, payload: { loading: true, requestId } });
      dispatch({ type: NEWS_TYPES.NEWS_ERROR, payload: "" });
      const params = new URLSearchParams({
        tab,
        topic,
        page: String(page),
        limit: String(NEWS_PAGE_SIZE),
      });

      if (Array.isArray(interests) && interests.length > 0) {
        params.set("interests", interests.join(","));
      }

      const res = await getDataAPI(
        `news?${params.toString()}`,
        token
      );

      dispatch({
        type: NEWS_TYPES.GET_NEWS_FEED,
        payload: {
          ...res.data,
          page,
          append,
          tab,
          topic,
          requestId,
        },
      });
      dispatch(getNewsProviderSummary(token));
      dispatch({ type: NEWS_TYPES.LOADING_NEWS, payload: { loading: false, requestId } });
    } catch (err) {
      dispatch({
        type: NEWS_TYPES.NEWS_ERROR,
        payload: { message: getErrorMessage(err), requestId },
      });
      dispatch({ type: NEWS_TYPES.LOADING_NEWS, payload: { loading: false, requestId } });
    }
  };

export const saveNewsArticle =
  ({ token, article, folder = "Saved" }) =>
  async (dispatch) => {
    try {
      const res = await postDataAPI("news/save", { ...article, folder }, token);
      dispatch({
        type: NEWS_TYPES.GET_NEWS_PREFERENCES,
        payload: res.data.preferences,
      });
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { success: res.data.msg },
      });
    } catch (err) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: getErrorMessage(err) },
      });
    }
  };

export const unsaveNewsArticle =
  ({ token, articleId }) =>
  async (dispatch) => {
    try {
      const res = await patchDataAPI("news/unsave", { articleId }, token);
      dispatch({
        type: NEWS_TYPES.GET_NEWS_PREFERENCES,
        payload: res.data.preferences,
      });
    } catch (err) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: getErrorMessage(err) },
      });
    }
  };

export const updateNewsFolder =
  ({ token, articleId, folder }) =>
  async (dispatch) => {
    try {
      const res = await patchDataAPI("news/folder", { articleId, folder }, token);
      dispatch({
        type: NEWS_TYPES.GET_NEWS_PREFERENCES,
        payload: res.data.preferences,
      });
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { success: res.data.msg },
      });
    } catch (err) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: getErrorMessage(err) },
      });
    }
  };

export const hideNewsArticle =
  ({ token, articleId }) =>
  async (dispatch) => {
    try {
      const res = await patchDataAPI("news/hide", { articleId }, token);
      dispatch({
        type: NEWS_TYPES.GET_NEWS_PREFERENCES,
        payload: res.data.preferences,
      });
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { success: res.data.msg },
      });
    } catch (err) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: getErrorMessage(err) },
      });
    }
  };

export const toggleNewsSourceFollow =
  ({ token, source }) =>
  async (dispatch) => {
    try {
      const res = await patchDataAPI("news/source/follow", { source }, token);
      dispatch({
        type: NEWS_TYPES.GET_NEWS_PREFERENCES,
        payload: res.data.preferences,
      });
    } catch (err) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: getErrorMessage(err) },
      });
    }
  };

export const toggleNewsSourceMute =
  ({ token, source }) =>
  async (dispatch) => {
    try {
      const res = await patchDataAPI("news/source/mute", { source }, token);
      dispatch({
        type: NEWS_TYPES.GET_NEWS_PREFERENCES,
        payload: res.data.preferences,
      });
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { success: res.data.msg },
      });
    } catch (err) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: getErrorMessage(err) },
      });
    }
  };

export const trackNewsRead =
  ({ token, article }) =>
  async (dispatch) => {
    try {
      const res = await postDataAPI("news/read", article, token);
      dispatch({
        type: NEWS_TYPES.GET_NEWS_PREFERENCES,
        payload: { readingHistory: res.data.readingHistory },
      });
    } catch (err) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: getErrorMessage(err) },
      });
    }
  };

export const shareNewsAsPost =
  ({ token, article, mode = "share" }) =>
  async (dispatch) => {
    try {
      const res = await postDataAPI("news/share", { article, mode }, token);
      dispatch({ type: POST_TYPES.CREATE_POST, payload: res.data.newPost });
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { success: res.data.msg },
      });
    } catch (err) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: getErrorMessage(err) },
      });
    }
  };

export const getNewsComments =
  ({ token, articleId }) =>
  async (dispatch) => {
    try {
      const res = await getDataAPI(`news/comments?articleId=${encodeURIComponent(articleId)}`, token);
      dispatch({
        type: NEWS_TYPES.GET_NEWS_COMMENTS,
        payload: {
          articleId,
          comments: res.data.comments,
        },
      });
    } catch (err) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: getErrorMessage(err) },
      });
    }
  };

export const createNewsComment =
  ({ token, article, content, onReply }) =>
  async (dispatch) => {
    try {
      const res = await postDataAPI(
        "news/comments",
        {
          articleId: article.articleId,
          articleUrl: article.url,
          articleTitle: article.title,
          articleImage: article.imageUrl,
          content,
          reply: onReply?.commentId || null,
          tag: onReply?.user || null,
        },
        token
      );

      dispatch({
        type: NEWS_TYPES.ADD_NEWS_COMMENT,
        payload: {
          articleId: article.articleId,
          comment: res.data.comment,
        },
      });
    } catch (err) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: getErrorMessage(err) },
      });
    }
  };

export const toggleNewsArticleLike =
  ({ token, article }) =>
  async (dispatch) => {
    try {
      const res = await patchDataAPI(
        "news/like",
        {
          articleId: article.articleId,
          articleUrl: article.url,
          articleTitle: article.title,
          articleImage: article.imageUrl,
          categories: article.categories || [],
        },
        token
      );

      dispatch({
        type: NEWS_TYPES.UPDATE_NEWS_ARTICLE_LIKES,
        payload: {
          articleId: res.data.articleId,
          likes: res.data.likes,
        },
      });
    } catch (err) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: getErrorMessage(err) },
      });
    }
  };

export const toggleNewsArticleReaction =
  ({ token, article, emoji }) =>
  async (dispatch) => {
    try {
      const res = await patchDataAPI(
        "news/reaction",
        {
          articleId: article.articleId,
          articleUrl: article.url,
          articleTitle: article.title,
          articleImage: article.imageUrl,
          emoji,
        },
        token
      );

      dispatch({
        type: NEWS_TYPES.UPDATE_NEWS_ARTICLE_REACTIONS,
        payload: {
          articleId: res.data.articleId,
          reactions: res.data.reactions,
        },
      });
    } catch (err) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: getErrorMessage(err) },
      });
    }
  };

export const toggleNewsCommentLike =
  ({ token, commentId }) =>
  async (dispatch) => {
    try {
      const res = await patchDataAPI(`news/comments/${commentId}/like`, {}, token);
      dispatch({
        type: NEWS_TYPES.UPDATE_NEWS_COMMENT,
        payload: {
          articleId: res.data.comment.articleId,
          comment: res.data.comment,
        },
      });
    } catch (err) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: getErrorMessage(err) },
      });
    }
  };

export const toggleNewsCommentReaction =
  ({ token, commentId, emoji }) =>
  async (dispatch) => {
    try {
      const res = await patchDataAPI(`news/comments/${commentId}/reaction`, { emoji }, token);
      dispatch({
        type: NEWS_TYPES.UPDATE_NEWS_COMMENT,
        payload: {
          articleId: res.data.comment.articleId,
          comment: res.data.comment,
        },
      });
    } catch (err) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: getErrorMessage(err) },
      });
    }
  };

export const reportNewsComment =
  ({ token, commentId }) =>
  async (dispatch) => {
    try {
      const res = await patchDataAPI(`news/comments/${commentId}/report`, {}, token);
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { success: res.data.msg },
      });
    } catch (err) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: getErrorMessage(err) },
      });
    }
  };
