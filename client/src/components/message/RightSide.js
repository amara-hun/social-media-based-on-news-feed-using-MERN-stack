import React, { useEffect, useState, useRef } from 'react';
import UserCard from "../UserCard";
import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';
import MsgDisplay from './MsgDisplay';
import Icons from "../Icons";
import { GLOBALTYPES } from '../../redux/actions/globalTypes';
import { audioShow, imageShow, videoShow } from '../../utils/mediaShow';
import { mediaUpload } from '../../utils/imageUpload';
import {
  addMessage,
  deleteMessageForMe,
  getMessages,
  markMessageSeen,
  MESSAGE_TYPES,
  reactMessage,
  setTyping,
  unsendMessage,
} from '../../redux/actions/messageAction';
import LoadIcon from '../../images/loading.gif';

const RightSide = () => {
    const { auth, message, theme, socket } = useSelector(state => state);
    const dispatch = useDispatch();
    const [user, setUser] = useState(null);
    const [text, setText] = useState('');
    const [page, setPage] = useState(0);
    const [data, setData] = useState([]);
    const { id } = useParams();
    const [media, setMedia] = useState([]);
    const [loadMedia, setLoadMedia] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [recordingSeconds, setRecordingSeconds] = useState(0);

    const refDisplay = useRef();
    const pageEnd = useRef();
    const mediaRecorderRef = useRef(null);
    const recordedChunksRef = useRef([]);
    const recordingIntervalRef = useRef(null);

    useEffect(() => {
      const newData = message.data.filter(
        (item) =>
          (item.sender === auth.user._id && item.recipient === id) ||
          (item.sender === id && item.recipient === auth.user._id)
      );
      setData(newData);
    }, [message.data, auth.user._id, id]);

    useEffect(() => {
      const newUser = message.users.find((user) => user._id === id);
      if (newUser) {
        setUser(newUser);
      }
    }, [message.users, id]);

    const handleChangeMedia = (e) => {
      const files = [...e.target.files];
    let err = "";
    let newMedia = [];

    files.forEach((file) => {
      if (!file) {
        return (err = "File does not exist.");
      }
      if (file.size > 1024 * 1024 * 10) {
        return (err = "Media size must be less than 10 mb.");
      }
      return newMedia.push(file);
    });
    if (err) {
      dispatch({ type: GLOBALTYPES.ALERT, payload: { error: err } });
    }
    setMedia([...media, ...newMedia]);
    };

    const handleDeleteMedia = (index) => {
      const newArr = [...media];
      newArr.splice(index, 1);
      setMedia(newArr);
    };

    const handleSubmit = async e => {
      e.preventDefault();
      if (!id) {
        return dispatch({
          type: GLOBALTYPES.ALERT,
          payload: { error: "Please select a conversation first." },
        });
      }
      if(!text.trim() && media.length === 0) return;
      setText('');
      setMedia([]);

      setLoadMedia(true);

      let newArr = [];
      if(media.length > 0) newArr = await mediaUpload(media);

      const msg = {
        sender: auth.user._id,
        recipient: id,
        text,
        media: newArr,
        createdAt: new Date().toISOString()
      }
      setLoadMedia(false);
      await dispatch(addMessage({msg, auth, socket}));
      if (refDisplay.current) {
        refDisplay.current.scrollIntoView({
          behaviour: "smooth",
          block: "end",
        });
      }
    };

    const handleReact = (msg, emoji) => {
      dispatch(reactMessage({ auth, message: msg, emoji, socket }));
    };

    const handleDeleteForMe = (msg) => {
      dispatch(deleteMessageForMe({ auth, message: msg }));
    };

    const handleUnsend = (msg) => {
      dispatch(unsendMessage({ auth, message: msg, socket }));
    };

    const handleTyping = (value) => {
      setText(value);
      if (!id) return;

      const isTyping = !!value.trim();
      dispatch(setTyping({ sender: auth.user._id, isTyping }));
      socket.emit(isTyping ? "typingMessage" : "stopTypingMessage", {
        recipient: id,
        sender: auth.user._id,
      });
    };

    const handleEmojiContent = (value) => {
      handleTyping(value);
    };

    const toggleRecording = async () => {
      if (isRecording && mediaRecorderRef.current) {
        mediaRecorderRef.current.stop();
        setIsRecording(false);
        clearInterval(recordingIntervalRef.current);
        recordingIntervalRef.current = null;
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new MediaRecorder(stream);
        recordedChunksRef.current = [];

        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            recordedChunksRef.current.push(event.data);
          }
        };

        mediaRecorder.onstop = () => {
          const blob = new Blob(recordedChunksRef.current, { type: "audio/webm" });
          const audioFile = new File([blob], `voice-note-${Date.now()}.webm`, {
            type: "audio/webm",
          });
          setMedia((prev) => [...prev, audioFile]);
          setRecordingSeconds(0);
          stream.getTracks().forEach((track) => track.stop());
        };

        mediaRecorder.start();
        mediaRecorderRef.current = mediaRecorder;
        setIsRecording(true);
        setRecordingSeconds(0);
        recordingIntervalRef.current = setInterval(() => {
          setRecordingSeconds((prev) => prev + 1);
        }, 1000);
      } catch (err) {
        dispatch({
          type: GLOBALTYPES.ALERT,
          payload: { error: "Microphone access is required for voice notes." },
        });
      }
    };

    useEffect(() => {
      if (id) {
        const getMessagesData = async () => {

          dispatch({type: MESSAGE_TYPES.GET_MESSAGES, payload: { messages: [] } });
          
          setPage(1);
          await dispatch(getMessages({ auth, id }));
          if(refDisplay.current){
            refDisplay.current.scrollIntoView({behaviour: 'smooth', block: 'end'});
          }
        };

        getMessagesData();
      }
    }, [id, dispatch, auth]);

    // load more

    useEffect(() => {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting) {
            setPage((p) => p + 1);
          }
        },
        {
          threshold: 0.1,
        }
      );
      observer.observe(pageEnd.current);
    }, [setPage]);

    useEffect(() => {
      if (id && message.resultData >= (page - 1) * 9 && page > 1) {
        dispatch(getMessages({ auth, id, page }));
      }
    }, [message.resultData, page, id, auth, dispatch]);

    useEffect(() => {
      if (refDisplay.current) {
        refDisplay.current.scrollIntoView({
          behaviour: "smooth",
          block: "end",
        });
      }
    }, [text])

    useEffect(() => {
      const unseenMessages = data.filter(
        (item) =>
          item.recipient === auth.user._id &&
          !item.seenBy?.some((seen) => seen.user === auth.user._id || seen.user?._id === auth.user._id)
      );

      unseenMessages.forEach((item) => {
        dispatch(markMessageSeen({ auth, message: item, socket }));
      });
    }, [data, auth, socket, dispatch]);

    useEffect(() => {
      return () => {
        if (recordingIntervalRef.current) {
          clearInterval(recordingIntervalRef.current);
        }
      };
    }, []);

    const formatDuration = (totalSeconds) => {
      const mins = Math.floor(totalSeconds / 60);
      const secs = totalSeconds % 60;
      return `${mins}:${secs.toString().padStart(2, "0")}`;
    };

    return (
      <>
        <div className="message_header">
          {user && (
            <UserCard user={user}>
              <i className="fas fa-trash text-danger" />
            </UserCard>
          )}
        </div>

        <div
          className="chat_container"
          style={{ height: media.length > 0 ? "calc(100% - 180px)" : "" }}
        >
          <div className="chat_display" ref={refDisplay}>
            <button style={{marginTop: '-25px', opacity: 0}} ref={pageEnd}>Load..</button>

            {data.map((msg, index) => (
              <div key={index}>
                {msg.sender !== auth.user._id && (
                  <div className="chat_row other_message">
                    <MsgDisplay
                      user={user}
                      msg={msg}
                      theme={theme}
                      isOwner={false}
                      onReact={(emoji) => handleReact(msg, emoji)}
                      onDeleteForMe={() => handleDeleteForMe(msg)}
                      onUnsend={() => handleUnsend(msg)}
                      showSeen={false}
                    />
                  </div>
                )}
                {msg.sender === auth.user._id && (
                  <div className="chat_row you_message">
                    <MsgDisplay
                      user={auth.user}
                      msg={msg}
                      theme={theme}
                      isOwner={true}
                      onReact={(emoji) => handleReact(msg, emoji)}
                      onDeleteForMe={() => handleDeleteForMe(msg)}
                      onUnsend={() => handleUnsend(msg)}
                      showSeen={!!msg.seenBy?.length}
                    />
                  </div>
                )}
              </div>
            ))}
            {loadMedia && (
              <div className="chat_row you_message">
                <img src={LoadIcon} alt="Loading..." />
              </div>
            )}
            {message.typing[id] && (
              <div className="chat_typing_status">{user?.username || "Someone"} is typing...</div>
            )}
          </div>
        </div>

        <div
          className="show_media"
          style={{ display: media.length > 0 ? "" : "none" }}
        >
          {media.map((item, index) => (
            <div key={index} id="file_media">
              {item.type.match(/video/i)
                ? videoShow(URL.createObjectURL(item), theme)
                : item.type.match(/audio/i)
                ? audioShow(URL.createObjectURL(item), theme)
                : imageShow(URL.createObjectURL(item), theme)}
              <span onClick={() => handleDeleteMedia(index)}>&times;</span>
            </div>
          ))}
        </div>

        <form className="chat_input" onSubmit={handleSubmit}>
          <input
            placeholder="Type a message."
            type="text"
            value={text}
            onChange={(e) => handleTyping(e.target.value)}
            style={{ filter: theme ? "invert(1)" : "invert(0)" , background: theme ? '#040404' : '', color: theme ? 'white' : ''}}
          />
          <Icons setContent={handleEmojiContent} content={text} theme={theme} />
          <div className={`recording_status ${isRecording ? "recording_status_live" : ""}`}>
            <button
              type="button"
              onClick={toggleRecording}
              className={`chat_icon_btn chat_mic_btn ${isRecording ? "chat_mic_btn_live" : ""}`}
            >
              {isRecording ? "Stop" : "Mic"}
            </button>
            <span className="recording_label">
              {isRecording ? `Recording ${formatDuration(recordingSeconds)}` : "Voice"}
            </span>
          </div>
          <div className="file_upload">
            <i className="fas fa-image color-c1" />
            <input
              type="file"
              name="file"
              id="file"
              multiple
              accept="image/*,video/*,audio/*"
              onChange={handleChangeMedia}
            />
          </div>
          <button
            type="submit"
            disabled={text || media.length > 0 ? false : true}
            className="material-icons"
          >
            near_me
          </button>
        </form>
      </>
    );
}

export default RightSide
