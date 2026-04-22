import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useDispatch, useSelector } from "react-redux";
import Avatar from "../Avatar";
import { addMessage, addUser } from "../../redux/actions/messageAction";
import { GLOBALTYPES } from "../../redux/actions/globalTypes";
import { getDataAPI } from "../../utils/fetchData";

const buildRecipients = (authUser) => {
  const combined = [...(authUser.followers || []), ...(authUser.following || [])];
  const seen = new Set();

  return combined.filter((user) => {
    if (!user?._id || user._id === authUser._id || seen.has(user._id)) return false;
    seen.add(user._id);
    return true;
  });
};

const NewsChatShareModal = ({ article, onClose }) => {
  const dispatch = useDispatch();
  const { auth, message, socket, theme } = useSelector((state) => state);
  const [search, setSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [sendingTo, setSendingTo] = useState("");

  const localRecipients = useMemo(() => buildRecipients(auth.user), [auth.user]);

  useEffect(() => {
    let active = true;

    const runSearch = async () => {
      const term = search.trim();
      if (!term) {
        setSearchResults([]);
        setSearching(false);
        return;
      }

      try {
        setSearching(true);
        const res = await getDataAPI(`search?username=${encodeURIComponent(term)}`, auth.token);
        if (!active) return;
        setSearchResults((res.data.users || []).filter((user) => user._id !== auth.user._id));
      } catch (err) {
        if (!active) return;
        setSearchResults([]);
      } finally {
        if (active) setSearching(false);
      }
    };

    const timer = setTimeout(runSearch, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, auth.token, auth.user._id]);

  const recipients = useMemo(() => {
    const source = search.trim() ? searchResults : localRecipients;
    const seen = new Set();
    return source.filter((user) => {
      if (!user?._id || seen.has(user._id)) return false;
      seen.add(user._id);
      return true;
    });
  }, [search, searchResults, localRecipients]);

  const handleSend = async (user) => {
    if (sendingTo) return;
    setSendingTo(user._id);

    const msg = {
      sender: auth.user._id,
      recipient: user._id,
      text: `Shared a news article with you:\n${article.title}\n${article.url}`,
      media: article.imageUrl ? [{ url: article.imageUrl, resource_type: "image" }] : [],
      createdAt: new Date().toISOString(),
    };

    await dispatch(addUser({ user, message }));
    await dispatch(addMessage({ msg, auth, socket }));
    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { success: `News shared with ${user.username}.` },
    });
    setSendingTo("");
    onClose();
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="share_modal" onClick={onClose}>
      <div
        className="share_modal-container news_chat_modal"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="share_modal-header news_chat_header">
          <span>Share News In Chat</span>
          <span onClick={onClose}>&times;</span>
        </div>

        <div
          className="news_chat_modal_body"
          style={{ filter: theme ? "invert(1)" : "invert(0)" }}
        >
          <div className="news_chat_preview">
            <strong>{article.title}</strong>
            <small>{article.source}</small>
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search follower, following, or username"
            className="news_chat_search"
          />

          <div className="news_chat_recipient_list">
            {searching && <div className="news_chat_empty">Searching users...</div>}

            {!searching &&
              recipients.map((user) => (
                <div key={user._id} className="news_chat_recipient_item">
                  <div className="news_chat_recipient_meta">
                    <Avatar src={user.avatar} size="small-avatar" />
                    <div className="news_chat_recipient_text">
                      <strong>{user.username}</strong>
                      <small>{user.fullname}</small>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSend(user)}
                    disabled={sendingTo === user._id}
                  >
                    {sendingTo === user._id ? "Sending..." : "Send"}
                  </button>
                </div>
              ))}

            {!searching && recipients.length === 0 && (
              <div className="news_chat_empty">
                {search.trim()
                  ? "No matching users found."
                  : "No followers or following available to share with."}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default NewsChatShareModal;
