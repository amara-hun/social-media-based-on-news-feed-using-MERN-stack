import React, { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import NewsCommentsDrawer from "./NewsCommentsDrawer";
import NewsChatShareModal from "./NewsChatShareModal";
import { GLOBALTYPES } from "../../redux/actions/globalTypes";
import LikeButton from "../LikeButton";
import {
  hideNewsArticle,
  NEWS_REACTIONS,
  saveNewsArticle,
  shareNewsAsPost,
  toggleNewsArticleLike,
  toggleNewsArticleReaction,
  toggleNewsSourceFollow,
  toggleNewsSourceMute,
  trackNewsRead,
  unsaveNewsArticle,
  updateNewsFolder,
} from "../../redux/actions/newsAction";

const NewsCard = ({ article }) => {
  const dispatch = useDispatch();
  const { auth, news } = useSelector((state) => state);
  const [showComments, setShowComments] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [showChatShare, setShowChatShare] = useState(false);
  const commentCount = typeof article.commentCount === "number"
    ? article.commentCount
    : (news.comments[article.articleId] || []).length;
  const likeCount = (article.likes || []).length;
  const reactionSummary = Array.from(
    new Set((article.reactions || []).map((item) => item.emoji))
  ).slice(0, 4);

  const isLiked = useMemo(
    () => (article.likes || []).some((item) => (item._id || item) === auth.user._id),
    [article.likes, auth.user._id]
  );

  const isSaved = useMemo(
    () => news.savedArticles.some((item) => item.articleId === article.articleId),
    [news.savedArticles, article.articleId]
  );

  const savedArticle = useMemo(
    () => news.savedArticles.find((item) => item.articleId === article.articleId),
    [news.savedArticles, article.articleId]
  );
  const fallbackUrl =
    article.url ||
    savedArticle?.url ||
    (String(article.articleId || "").startsWith("http") ? article.articleId : "");
  const fallbackSource = (() => {
    if (article.source || savedArticle?.source) return article.source || savedArticle?.source;

    try {
      return fallbackUrl ? new URL(fallbackUrl).hostname.replace(/^www\./, "") : "News";
    } catch (err) {
      return "News";
    }
  })();
  const displayTitle =
    article.title ||
    savedArticle?.title ||
    (fallbackSource && fallbackSource !== "News" ? fallbackSource : "Saved article");
  const displaySnippet =
    article.snippet ||
    article.description ||
    savedArticle?.snippet ||
    savedArticle?.description ||
    "Open this article to read more.";
  const displayImage = article.imageUrl || savedArticle?.imageUrl || "";
  const displaySource = fallbackSource;
  const displayUrl = fallbackUrl;
  const displayPublishedAt = article.publishedAt || savedArticle?.publishedAt || "";
  const displayProvider = article.provider || savedArticle?.provider || "";
  const displayFolder = article.folder || savedArticle?.folder || "";
  const displaySentiment = article.sentiment || savedArticle?.sentiment || "neutral";
  const displayFactCheckStatus = String(
    article.factCheckStatus || savedArticle?.factCheckStatus || "unverified"
  );
  const isFeatured = Boolean(article.featured || savedArticle?.featured);
  const isBreaking = Boolean(article.isBreaking || savedArticle?.isBreaking);
  const resolvedArticle = {
    ...savedArticle,
    ...article,
    title: displayTitle,
    snippet: displaySnippet,
    description: article.description || savedArticle?.description || displaySnippet,
    imageUrl: displayImage,
    source: displaySource,
    url: displayUrl,
    publishedAt: displayPublishedAt,
    provider: displayProvider,
    folder: displayFolder,
    sentiment: displaySentiment,
    factCheckStatus: displayFactCheckStatus,
    featured: isFeatured,
    isBreaking,
  };
  const publishedLabel = displayPublishedAt
    ? new Date(displayPublishedAt).toLocaleString()
    : "Saved article";

  const handleSaveToggle = () => {
    if (isSaved) {
      dispatch(unsaveNewsArticle({ token: auth.token, articleId: article.articleId }));
    } else {
      dispatch(saveNewsArticle({ token: auth.token, article: resolvedArticle }));
    }
  };

  const handleMoveFolder = () => {
    if (!isSaved) return;
    const nextFolder =
      savedArticle?.folder === "Saved"
        ? "Current Affairs"
        : savedArticle?.folder === "Current Affairs"
        ? "Deep Dive"
        : "Saved";

    dispatch(
      updateNewsFolder({
        token: auth.token,
        articleId: article.articleId,
        folder: nextFolder,
      })
    );
  };

  const handleHide = () => {
    dispatch(hideNewsArticle({ token: auth.token, articleId: article.articleId }));
  };

  const handleLike = () => {
    dispatch(toggleNewsArticleLike({ token: auth.token, article: resolvedArticle }));
  };

  const handleShare = async () => {
    try {
      const shareData = {
        title: displayTitle,
        text: displaySnippet,
        url: displayUrl,
      };

      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(displayUrl);
        dispatch({
          type: GLOBALTYPES.ALERT,
          payload: { success: "Article link copied." },
        });
      }
    } catch (err) {
      if (err?.name === "AbortError") return;
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: "Unable to share this article right now." },
      });
    }
  };

  const handleOpenArticle = () => {
    if (!displayUrl) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: "This article link is unavailable right now." },
      });
      return;
    }
    dispatch(trackNewsRead({ token: auth.token, article: resolvedArticle }));
    window.open(displayUrl, "_blank", "noopener,noreferrer");
  };

  const handlePrimaryKeyDown = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleOpenArticle();
    }
  };

  const handleReaction = (emoji) => {
    dispatch(toggleNewsArticleReaction({ token: auth.token, article: resolvedArticle, emoji }));
    setShowReactions(false);
  };

  const stopPropagation = (event) => {
    event.stopPropagation();
  };

  return (
    <article className="news_card">
      <div
        className="news_card_primary news_card_clickable"
        onClick={handleOpenArticle}
        onKeyDown={handlePrimaryKeyDown}
        role="button"
        tabIndex={0}
        aria-label={`Open article: ${displayTitle}`}
      >
        {displayImage && (
          <img src={displayImage} alt={displayTitle} className="news_card_image" />
        )}
        <div className="news_card_body">
        <div className="news_card_meta">
          <span>
            {displaySource}
            {displayProvider && <small className="news_provider_label"> via {displayProvider}</small>}
          </span>
          <span>{publishedLabel}</span>
        </div>

        <div className="news_card_badges">
          {displayFolder && <span className="news_badge featured">{displayFolder}</span>}
          {isBreaking && <span className="news_badge breaking">Breaking</span>}
          <span className={`news_badge sentiment_${displaySentiment}`}>{displaySentiment}</span>
          {isFeatured && <span className="news_badge featured">Featured</span>}
          {displayFactCheckStatus !== "unverified" && (
            <span className="news_badge factcheck">{displayFactCheckStatus.replace("_", " ")}</span>
          )}
        </div>

        <h3>{displayTitle}</h3>
        <p>{displaySnippet}</p>

        {!!reactionSummary.length && (
          <div className="news_reaction_summary">{reactionSummary.join(" ")} reacted</div>
        )}
        </div>
      </div>

      <div className="news_card_body">
        <div className="card_icon_menu news_icon_menu">
          <div className="d-flex">
            <span onClick={stopPropagation}>
              <LikeButton
                isLike={isLiked}
                handleLike={handleLike}
                handleUnLike={handleLike}
                disableThemeFilter
              />
            </span>
            <i className="far fa-comments" onClick={(event) => {
              stopPropagation(event);
              setShowComments((prev) => !prev);
            }} />
            <i className="fa fa-share" onClick={(event) => {
              stopPropagation(event);
              handleShare();
            }} />
            <i className="far fa-grin-stars" onClick={(event) => {
              stopPropagation(event);
              setShowReactions((prev) => !prev);
            }} />
          </div>
          {isSaved ? (
            <i className="fas text-info fa-bookmark" onClick={(event) => {
              stopPropagation(event);
              handleSaveToggle();
            }} />
          ) : (
            <i className="far fa-bookmark" onClick={(event) => {
              stopPropagation(event);
              handleSaveToggle();
            }} />
          )}
        </div>

        {showReactions && (
          <div className="news_reaction_picker" onClick={stopPropagation}>
            {NEWS_REACTIONS.map((emoji) => (
              <button key={emoji} type="button" onClick={() => handleReaction(emoji)}>
                {emoji}
              </button>
            ))}
          </div>
        )}

        <div className="news_footer_meta">
          <div className="news_footer_counts">
            <h6>{likeCount} likes</h6>
            <h6>{commentCount} comments</h6>
          </div>
          <div className="news_footer_links" onClick={stopPropagation}>
            <button type="button" onClick={handleOpenArticle}>
              Read
            </button>
            <button type="button" onClick={handleHide}>
              Hide
            </button>
          </div>
        </div>

        <div className="news_secondary_actions" onClick={stopPropagation}>
          <button
            type="button"
            onClick={() => dispatch(shareNewsAsPost({ token: auth.token, article: resolvedArticle, mode: "share" }))}
          >
            Share as post
          </button>
          <button type="button" onClick={() => setShowChatShare(true)}>
            Share in chat
          </button>
          <button type="button" onClick={() => dispatch(toggleNewsSourceFollow({ token: auth.token, source: displaySource }))}>
            {news.followedSources.includes(displaySource) ? "Unfollow source" : "Follow source"}
          </button>
          <button type="button" onClick={() => dispatch(toggleNewsSourceMute({ token: auth.token, source: displaySource }))}>
            {news.mutedSources.includes(displaySource) ? "Unmute source" : "Mute source"}
          </button>
          {isSaved && (
            <button type="button" onClick={handleMoveFolder}>
              Folder: {savedArticle?.folder || "Saved"}
            </button>
          )}
        </div>
      </div>
      <NewsCommentsDrawer article={resolvedArticle} open={showComments} />
      {showChatShare && (
        <NewsChatShareModal article={resolvedArticle} onClose={() => setShowChatShare(false)} />
      )}
    </article>
  );
};

export default NewsCard;
