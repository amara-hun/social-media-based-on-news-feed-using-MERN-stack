import { GLOBALTYPES } from "./globalTypes";
import {
  postDataAPI,
  getDataAPI,
  patchDataAPI,
  deleteDataAPI,
} from "../../utils/fetchData";

const getErrorMessage = (err) =>
  err?.response?.data?.msg || err?.message || "Something went wrong.";

export const MESSAGE_TYPES = {
  ADD_USER: "ADD_USER",
  ADD_MESSAGE: "ADD_MESSAGE",
  GET_CONVERSATIONS: "GET_CONVERSATIONS",
  GET_MESSAGES: "GET_MESSAGES",
  UPDATE_MESSAGE: "UPDATE_MESSAGE",
  DELETE_MESSAGE_FOR_ME: "DELETE_MESSAGE_FOR_ME",
  SET_TYPING: "SET_TYPING",
};

export const addUser = ({ user, message }) => async (dispatch) => {
    if(message.users.every(item => item._id !== user._id)){
        dispatch({type: MESSAGE_TYPES.ADD_USER, payload: {...user, text: '', media: []} });
    }
};

export const addMessage = ({ msg, auth, socket }) => async (dispatch) => {
  try {
    const res = await postDataAPI('message', msg, auth.token);
    dispatch({ type: MESSAGE_TYPES.ADD_MESSAGE, payload: res.data.message });
    socket.emit('addMessage', res.data.message);
  } catch (err) {
    dispatch({ type: GLOBALTYPES.ALERT, payload: { error: getErrorMessage(err) } });
  }
}

export const getConversations = ({auth, page = 1 }) => async (dispatch) => {
try {
    const res = await getDataAPI(`conversations?limit=${page * 9}`, auth.token);
    let newArr = [];
    res.data.conversations.forEach(item => {
      item.recipients.forEach(cv => {
        if(cv._id !== auth.user._id){
          newArr.push({...cv, text: item.text, media: item.media});
        }
      })
    });

    dispatch({ type: MESSAGE_TYPES.GET_CONVERSATIONS, payload: {newArr, result: res.data.result} });
  } catch (err) {
    dispatch({ type: GLOBALTYPES.ALERT, payload: { error: getErrorMessage(err) } });
  }

}



export const getMessages = ({ auth, id, page = 1 }) => async (dispatch) => {
  try {
    if (!auth?.token || !id) return;
    const res = await getDataAPI(`message/${id}?limit=${page * 9}`, auth.token);

    dispatch({ type: MESSAGE_TYPES.GET_MESSAGES, payload: res.data });
  } catch (err) {
    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { error: getErrorMessage(err) },
    });
  }
};

export const reactMessage = ({ auth, message, emoji, socket }) => async (dispatch) => {
  try {
    const res = await patchDataAPI(`message/${message._id}/reaction`, { emoji }, auth.token);
    dispatch({ type: MESSAGE_TYPES.UPDATE_MESSAGE, payload: res.data.message });
    socket.emit("messageReaction", {
      recipients: [message.sender, message.recipient],
      message: res.data.message,
    });
  } catch (err) {
    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { error: getErrorMessage(err) },
    });
  }
};

export const markMessageSeen = ({ auth, message, socket }) => async (dispatch) => {
  try {
    const res = await patchDataAPI(`message/${message._id}/seen`, {}, auth.token);
    dispatch({ type: MESSAGE_TYPES.UPDATE_MESSAGE, payload: res.data.message });
    socket.emit("messageSeen", {
      senderId: message.sender,
      message: res.data.message,
    });
  } catch (err) {
    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { error: getErrorMessage(err) },
    });
  }
};

export const deleteMessageForMe = ({ auth, message }) => async (dispatch) => {
  try {
    const res = await patchDataAPI(`message/${message._id}/delete-for-me`, {}, auth.token);
    dispatch({
      type: MESSAGE_TYPES.DELETE_MESSAGE_FOR_ME,
      payload: { messageId: res.data.messageId, userId: res.data.userId },
    });
  } catch (err) {
    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { error: getErrorMessage(err) },
    });
  }
};

export const unsendMessage = ({ auth, message, socket }) => async (dispatch) => {
  try {
    const res = await deleteDataAPI(`message/${message._id}`, auth.token);
    dispatch({ type: MESSAGE_TYPES.UPDATE_MESSAGE, payload: res.data.message });
    socket.emit("messageUnsent", {
      recipients: [message.sender, message.recipient],
      message: res.data.message,
    });
  } catch (err) {
    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { error: getErrorMessage(err) },
    });
  }
};

export const setTyping = (payload) => ({
  type: MESSAGE_TYPES.SET_TYPING,
  payload,
});
