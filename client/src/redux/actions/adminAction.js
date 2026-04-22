import { GLOBALTYPES } from "./globalTypes";
import { getDataAPI, deleteDataAPI, patchDataAPI } from "../../utils/fetchData";
import { createNotify } from "./notifyAction";

export const ADMIN_TYPES = {
  GET_TOTAL_USERS: "GET_TOTAL_USERS",
  GET_TOTAL_POSTS: "GET_TOTAL_POSTS",
  GET_TOTAL_COMMENTS: "GET_TOTAL_COMMENTS",
  GET_TOTAL_LIKES: "GET_TOTAL_LIKES",
  GET_TOTAL_SPAM_POSTS: "GET_TOTAL_SPAM_POSTS",
  GET_TOTAL_ACTIVE_USERS: "GET_TOTAL_ACTIVE_USERS",
  GET_SPAM_POSTS: "GET_SPAM_POSTS",
  GET_AUDIT_LOGS: "GET_AUDIT_LOGS",
  GET_MANAGED_USERS: "GET_MANAGED_USERS",
  UPDATE_MANAGED_USER: "UPDATE_MANAGED_USER",
  DELETE_MANAGED_USER: "DELETE_MANAGED_USER",
  LOADING_ADMIN: "LOADING_ADMIN",
  DELETE_POST: "DELETE_POST",
};

const getErrorMessage = (err) =>
  err?.response?.data?.msg || err?.message || "Something went wrong.";

const handleAdminError = (dispatch, err) => {
  dispatch({
    type: GLOBALTYPES.ALERT,
    payload: {
      error: getErrorMessage(err),
    },
  });
};

export const getTotalUsers = (token) => async (dispatch) => {
  try {
    dispatch({ type: ADMIN_TYPES.LOADING_ADMIN, payload: true });
    const res = await getDataAPI("get_total_users", token);
    dispatch({ type: ADMIN_TYPES.GET_TOTAL_USERS, payload: res.data });
    dispatch({ type: ADMIN_TYPES.LOADING_ADMIN, payload: false });
  } catch (err) {
    handleAdminError(dispatch, err);
  }
};

export const getTotalPosts = (token) => async (dispatch) => {
  try {
    dispatch({ type: ADMIN_TYPES.LOADING_ADMIN, payload: true });
    const res = await getDataAPI("get_total_posts", token);
    dispatch({ type: ADMIN_TYPES.GET_TOTAL_POSTS, payload: res.data });
    dispatch({ type: ADMIN_TYPES.LOADING_ADMIN, payload: false });
  } catch (err) {
    handleAdminError(dispatch, err);
  }
};

export const getTotalComments = (token) => async (dispatch) => {
  try {
    dispatch({ type: ADMIN_TYPES.LOADING_ADMIN, payload: true });
    const res = await getDataAPI("get_total_comments", token);
    dispatch({ type: ADMIN_TYPES.GET_TOTAL_COMMENTS, payload: res.data });
    dispatch({ type: ADMIN_TYPES.LOADING_ADMIN, payload: false });
  } catch (err) {
    handleAdminError(dispatch, err);
  }
};

export const getTotalLikes = (token) => async (dispatch) => {
  try {
    dispatch({ type: ADMIN_TYPES.LOADING_ADMIN, payload: true });
    const res = await getDataAPI("get_total_likes", token);
    dispatch({ type: ADMIN_TYPES.GET_TOTAL_LIKES, payload: res.data });
    dispatch({ type: ADMIN_TYPES.LOADING_ADMIN, payload: false });
  } catch (err) {
    handleAdminError(dispatch, err);
  }
};

export const getTotalSpamPosts = (token) => async (dispatch) => {
  try {
    dispatch({ type: ADMIN_TYPES.LOADING_ADMIN, payload: true });
    const res = await getDataAPI("get_total_spam_posts", token);
    dispatch({ type: ADMIN_TYPES.GET_TOTAL_SPAM_POSTS, payload: res.data });
    dispatch({ type: ADMIN_TYPES.LOADING_ADMIN, payload: false });
  } catch (err) {
    handleAdminError(dispatch, err);
  }
};

export const getSpamPosts = (token) => async (dispatch) => {
  try {
    dispatch({ type: ADMIN_TYPES.LOADING_ADMIN, payload: true });
    const res = await getDataAPI("get_spam_posts", token);
    dispatch({ type: ADMIN_TYPES.GET_SPAM_POSTS, payload: res.data.spamPosts });
    dispatch({ type: ADMIN_TYPES.LOADING_ADMIN, payload: false });
  } catch (err) {
    handleAdminError(dispatch, err);
  }
};

export const deleteSpamPost = ({ post, auth, socket }) => async (dispatch) => {
  dispatch({ type: ADMIN_TYPES.DELETE_POST, payload: post });

  try {
    const res = await deleteDataAPI(`delete_spam_posts/${post._id}`, auth.token);

    dispatch({ type: GLOBALTYPES.ALERT, payload: { success: res.data.msg } });

    const msg = {
      id: auth.user._id,
      text: "Your Post is deleted due to too many reports.",
      recipients: [post.user._id],
      url: `/profile/${post.user._id}`,
    };

    dispatch(createNotify({ msg, auth, socket }));
  } catch (err) {
    handleAdminError(dispatch, err);
  }
};

export const getTotalActiveUsers = ({ auth, socket }) => async (dispatch) => {
  try {
    if (!socket?.emit) {
      throw new Error("Socket connection is unavailable.");
    }

    socket.emit("getActiveUsers", auth.user._id);
  } catch (err) {
    handleAdminError(dispatch, err);
  }
};

export const getAuditLogs = (token) => async (dispatch) => {
  try {
    dispatch({ type: ADMIN_TYPES.LOADING_ADMIN, payload: true });
    const res = await getDataAPI("audit_logs", token);
    dispatch({ type: ADMIN_TYPES.GET_AUDIT_LOGS, payload: res.data.logs });
    dispatch({ type: ADMIN_TYPES.LOADING_ADMIN, payload: false });
  } catch (err) {
    handleAdminError(dispatch, err);
  }
};

export const getManagedUsers = ({ token, search = "" }) => async (dispatch) => {
  try {
    dispatch({ type: ADMIN_TYPES.LOADING_ADMIN, payload: true });
    const query = search ? `?search=${encodeURIComponent(search)}` : "";
    const res = await getDataAPI(`admin/users${query}`, token);
    dispatch({ type: ADMIN_TYPES.GET_MANAGED_USERS, payload: res.data.users });
    dispatch({ type: ADMIN_TYPES.LOADING_ADMIN, payload: false });
  } catch (err) {
    handleAdminError(dispatch, err);
  }
};

export const updateManagedUserRole = ({ token, userId, role }) => async (dispatch) => {
  try {
    dispatch({ type: ADMIN_TYPES.LOADING_ADMIN, payload: true });
    const res = await patchDataAPI(`admin/users/${userId}/role`, { role }, token);
    dispatch({ type: ADMIN_TYPES.UPDATE_MANAGED_USER, payload: res.data.user });
    dispatch({ type: GLOBALTYPES.ALERT, payload: { success: res.data.msg } });
    dispatch({ type: ADMIN_TYPES.LOADING_ADMIN, payload: false });
  } catch (err) {
    handleAdminError(dispatch, err);
  }
};

export const deleteManagedUser = ({ token, userId }) => async (dispatch) => {
  try {
    dispatch({ type: ADMIN_TYPES.LOADING_ADMIN, payload: true });
    const res = await deleteDataAPI(`admin/users/${userId}`, token);
    dispatch({ type: ADMIN_TYPES.DELETE_MANAGED_USER, payload: userId });
    dispatch({ type: GLOBALTYPES.ALERT, payload: { success: res.data.msg } });
    dispatch({ type: ADMIN_TYPES.LOADING_ADMIN, payload: false });
  } catch (err) {
    handleAdminError(dispatch, err);
  }
};
