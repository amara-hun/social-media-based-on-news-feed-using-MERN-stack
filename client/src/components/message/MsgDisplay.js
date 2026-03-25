import React from "react";
import Avatar from "../Avatar";
import { audioShow, imageShow, videoShow } from "../../utils/mediaShow";

const REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🔥"];

const MsgDisplay = ({
  user,
  msg,
  theme,
  isOwner,
  onReact,
  onDeleteForMe,
  onUnsend,
  showSeen,
}) => {
  const reactionSummary = (msg.reactions || []).map((item) => item.emoji).join(" ");

  return (
    <>
      <div className="chat_title">
        <Avatar src={user.avatar} size="small-avatar" />
        <span>{user.username}</span>
      </div>

      <div className="chat_bubble_actions">
        <div className={`chat_bubble ${isOwner ? "chat_bubble_owner" : "chat_bubble_other"} ${msg.isUnsent ? "chat_bubble_unsent" : ""}`}>
          {msg.isUnsent ? (
            <div className="chat_unsent_label">Message unsent.</div>
          ) : (
            <>
              {msg.text && (
                <div
                  className="chat_text"
                  style={{ filter: theme ? "invert(1)" : "invert(0)" }}
                >
                  {msg.text}
                </div>
              )}

              {msg.media &&
                msg.media.map((item, index) => (
                  <div
                    key={index}
                    className={
                      item.resource_type === "audio" || item.url.match(/audio/i)
                        ? "chat_media_voice"
                        : "chat_media_frame"
                    }
                  >
                    {item.resource_type === "video" || item.url.match(/video/i)
                      ? videoShow(item.url, theme)
                      : item.resource_type === "audio" || item.url.match(/audio/i)
                      ? audioShow(item.url, theme)
                      : imageShow(item.url, theme)}
                  </div>
                ))}
            </>
          )}

          {!!reactionSummary && <div className="chat_reaction_summary">{reactionSummary}</div>}

          <div className="chat_time">
            {new Date(msg.createdAt).toLocaleString()}
            {showSeen && <span className="chat_seen_tag">Seen</span>}
          </div>
        </div>

        <div className="chat_actions">
          <div className="chat_reaction_picker">
            {REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => onReact(emoji)}
                className="chat_icon_btn"
              >
                {emoji}
              </button>
            ))}
          </div>
          <button type="button" onClick={onDeleteForMe} className="chat_action_btn">
            Remove
          </button>
          {isOwner && !msg.isUnsent && (
            <button type="button" onClick={onUnsend} className="chat_action_btn text-danger">
              Unsend
            </button>
          )}
        </div>
      </div>
    </>
  );
};

export default MsgDisplay;
