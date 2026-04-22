import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Avatar from "../Avatar";
import { Link } from "react-router-dom";
import moment from "moment";
import Icons from "../Icons";
import LikeButton from "../LikeButton";
import {
  createNewsComment,
  getNewsComments,
  NEWS_REACTIONS,
  reportNewsComment,
  toggleNewsCommentLike,
  toggleNewsCommentReaction,
} from "../../redux/actions/newsAction";

const NewsCommentItem = ({ comment, article, replyMap, depth = 0 }) => {
  const dispatch = useDispatch();
  const { auth, theme } = useSelector((state) => state);
  const [onReply, setOnReply] = useState(false);
  const [content, setContent] = useState("");

  const isLiked = comment.likes.some((item) => (item._id || item) === auth.user._id);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!content.trim()) return setOnReply(false);
    dispatch(
      createNewsComment({
        token: auth.token,
        article,
        content,
        onReply: { commentId: comment._id, user: comment.user },
      })
    );
    setContent("");
    setOnReply(false);
  };

  return (
    <div className="comment_display">
      <div className="comment_card mt-2" style={{ marginLeft: `${depth * 18}px` }}>
        <Link to={`/profile/${comment.user._id}`} className="d-flex text-dark">
          <Avatar src={comment.user.avatar} size="small-avatar" />
          <h6 className="mx-1">{comment.user.username}</h6>
        </Link>

        <div className="comment_content">
          <div
            className="flex-fill"
            style={{
              filter: "invert(0)",
              color: theme ? "white" : "#111",
            }}
          >
            <div>
              {comment.tag && comment.tag._id !== comment.user._id && (
                <Link
                  to={`/profile/${comment.tag._id}`}
                  style={{ textDecoration: "none" }}
                  className="me-1"
                >
                  @{comment.tag.username}
                </Link>
              )}
              <span>{comment.content}</span>
            </div>

            <div style={{ cursor: "pointer" }}>
              <small className="text-muted" style={{ marginRight: "9px" }}>
                {moment(comment.createdAt).fromNow()}
              </small>
              <small style={{ fontWeight: "bold", marginRight: "9px" }}>
                {comment.likes.length} likes
              </small>
              <small style={{ fontWeight: "bold", marginRight: "9px" }} onClick={() => setOnReply((prev) => !prev)}>
                {onReply ? "cancel" : "reply"}
              </small>
              <small
                style={{ fontWeight: "bold", marginRight: "9px" }}
                onClick={() => dispatch(reportNewsComment({ token: auth.token, commentId: comment._id }))}
              >
                report
              </small>
            </div>

            {!!comment.reactions?.length && (
              <div className="news_comment_reactions">
                {Array.from(new Set(comment.reactions.map((item) => item.emoji))).join(" ")}
              </div>
            )}
          </div>
          <div className="d-flex align-items-center" style={{ cursor: "pointer" }}>
            <LikeButton
              isLike={isLiked}
              disableThemeFilter
              handleLike={() =>
                dispatch(toggleNewsCommentLike({ token: auth.token, commentId: comment._id }))
              }
              handleUnLike={() =>
                dispatch(toggleNewsCommentLike({ token: auth.token, commentId: comment._id }))
              }
            />
          </div>
        </div>
      </div>

      <div className="news_comment_reaction_picker" style={{ marginLeft: `${depth * 18 + 46}px` }}>
        {NEWS_REACTIONS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() =>
              dispatch(toggleNewsCommentReaction({ token: auth.token, commentId: comment._id, emoji }))
            }
          >
            {emoji}
          </button>
        ))}
      </div>

      {onReply && (
        <form onSubmit={handleSubmit} className="card-footer comment_input news_comment_input">
          <Link
            style={{ textDecoration: "none" }}
            className="mr-1"
            to={`/profile/${comment.user._id}`}
          >
            @{comment.user.username}
          </Link>
          <input
            type="text"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write a reply..."
            style={{
              filter: "invert(0)",
              color: theme ? "white" : "#111",
              background: theme ? "rgb(0,0,0,0.3)" : "",
            }}
          />
          <button type="submit" className="postBtn">
            Reply
          </button>
        </form>
      )}

      {(replyMap[String(comment._id)] || []).map((reply) => (
        <NewsCommentItem
          key={reply._id}
          comment={reply}
          article={article}
          replyMap={replyMap}
          depth={depth + 1}
        />
      ))}
    </div>
  );
};

const NewsCommentsDrawer = ({ article, open }) => {
  const dispatch = useDispatch();
  const { auth, news, theme } = useSelector((state) => state);
  const [content, setContent] = useState("");

  useEffect(() => {
    if (open) {
      dispatch(getNewsComments({ token: auth.token, articleId: article.articleId }));
    }
  }, [open, dispatch, auth.token, article.articleId]);

  const comments = useMemo(() => news.comments[article.articleId] || [], [news.comments, article.articleId]);
  const rootComments = comments.filter((comment) => !comment.reply);
  const replyMap = comments.reduce((acc, comment) => {
    if (comment.reply) {
      const key = String(comment.reply);
      acc[key] = [...(acc[key] || []), comment];
    }
    return acc;
  }, {});

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    dispatch(createNewsComment({ token: auth.token, article, content }));
    setContent("");
  };

  return (
    <div className="news_comments_drawer">
      <form onSubmit={handleSubmit} className="card-footer comment_input news_comment_input">
        <input
          type="text"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Add comments..."
          style={{
            filter: "invert(0)",
            color: theme ? "white" : "#111",
            background: theme ? "rgb(0,0,0,0.3)" : "",
          }}
        />
        <Icons setContent={setContent} content={content} theme={theme} />
        <button type="submit" className="postBtn">
          Post
        </button>
      </form>

      <div className="comments news_comment_list">
        {rootComments.map((comment) => (
          <NewsCommentItem
            key={comment._id}
            comment={comment}
            article={article}
            replyMap={replyMap}
          />
        ))}
        {comments.length === 0 && (
          <div className="news_comment_empty">No comments yet. Start the discussion.</div>
        )}
      </div>
    </div>
  );
};

export default NewsCommentsDrawer;
