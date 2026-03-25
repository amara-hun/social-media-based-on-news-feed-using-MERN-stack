import { MESSAGE_TYPES } from "../actions/messageAction";

const initialState = {
    users: [],
    resultUsers: 0,
    data: [],
    resultData: 0,
    firstLoad: false,
    typing: {}
};

const updateConversationPreview = (users, message) =>
  users.map((user) =>
    user._id === message.recipient || user._id === message.sender
      ? {
          ...user,
          text: message.isUnsent ? "Message unsent." : message.text,
          media: message.media || [],
        }
      : user
  );

const messageReducer = (state = initialState, action) => {
  switch (action.type) {
    case MESSAGE_TYPES.ADD_USER:
      return {
        ...state,
        users: [...state.users, action.payload],
      };

    case MESSAGE_TYPES.ADD_MESSAGE:
      return {
        ...state,
        data: [...state.data, action.payload],
        users: updateConversationPreview(state.users, action.payload),
      };

    case MESSAGE_TYPES.GET_CONVERSATIONS:
      return {
        ...state,
        users: action.payload.newArr,
        resultUsers: action.payload.result,
        firstLoad: true
      };

    case MESSAGE_TYPES.GET_MESSAGES:
      return {
        ...state,
        data: action.payload.messages.reverse(),
        resultData: action.payload.result,
      };

    case MESSAGE_TYPES.UPDATE_MESSAGE:
      return {
        ...state,
        data: state.data.map((item) =>
          item._id === action.payload._id ? action.payload : item
        ),
        users: updateConversationPreview(state.users, action.payload),
      };

    case MESSAGE_TYPES.DELETE_MESSAGE_FOR_ME:
      return {
        ...state,
        data: state.data.filter((item) => item._id !== action.payload.messageId),
      };

    case MESSAGE_TYPES.SET_TYPING:
      return {
        ...state,
        typing: {
          ...state.typing,
          [action.payload.sender]: action.payload.isTyping,
        },
      };

    default:
      return state;
  }
};

export default messageReducer;
