import React, { useState, useEffect } from 'react'
import { Link } from "react-router-dom";
import LikeButton from '../../LikeButton';
import { useSelector, useDispatch } from "react-redux";
import { likePost, savePost, unLikePost, unSavePost } from "../../../redux/actions/postAction";


const CardFooter = ({ post, onShare }) => {
  const [isLike, setIsLike] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loadLike, setLoadLike] = useState(false);
  const [saveLoad, setSaveLoad] = useState(false);

  const dispatch = useDispatch();
  const { auth, socket } = useSelector((state) => state);

  useEffect(() => {
    if (post.likes.find((like) => like._id === auth.user._id)) {
      setIsLike(true);
    }else{
      setIsLike(false);
    }
  }, [post.likes, auth.user._id]);

  const handleLike = async () => {
    if(loadLike) return;
    setLoadLike(true);
    await dispatch( likePost({post, auth, socket}) );
    setLoadLike(false);
  };

  const handleUnLike = async () => {
    if(loadLike) return;
    setLoadLike(true);
    await dispatch( unLikePost({post, auth, socket}) );
    setLoadLike(false);
  };

    const handleSavePost = async () => {
      if (saveLoad) return;
      setSaveLoad(true);
      await dispatch(savePost({ post, auth }));
      setSaveLoad(false);
    };

    const handleUnSavePost = async () => {
      if (saveLoad) return;
      setSaveLoad(true);
      await dispatch(unSavePost({ post, auth }));
      setSaveLoad(false);
    };

    useEffect(() => {
      if (auth.user.saved.find(id => id === post._id)) {
        setSaved(true);
      } else {
        setSaved(false);
      }
    }, [post._id, auth.user.saved]);

    return (
      <div className="card_footer post_feed_footer">
        <div className="card_icon_menu post_feed_action_bar">
          <div className="d-flex">
            <span className="post_feed_icon_button" aria-label="Like post">
              <LikeButton
                isLike={isLike}
                handleLike={handleLike}
                handleUnLike={handleUnLike}
                disableThemeFilter
              />
            </span>
            <Link
              to={`/post/${post._id}`}
              className="post_feed_action_link"
              aria-label="Open comments"
            >
              <i className="far fa-comments" />
            </Link>
            <button
              type="button"
              className="post_feed_action_link"
              aria-label="Share post"
              onClick={onShare}
            >
              <i className="fa fa-share" />
            </button>
          </div>
          {saved ? (
            <button
              type="button"
              className="post_feed_save_button is_saved"
              aria-label="Unsave post"
              onClick={handleUnSavePost}
            >
              <i className="fas fa-bookmark" />
            </button>
          ) : (
            <button
              type="button"
              className="post_feed_save_button"
              aria-label="Save post"
              onClick={handleSavePost}
            >
              <i className="far fa-bookmark" />
            </button>
          )}
        </div>
        <div className="post_feed_stats">
          <h6 className="post_feed_stat">
            <span>{post.likes.length}</span> likes
          </h6>
          <h6 className="post_feed_stat">
            <span>{post.comments.length}</span> comments
          </h6>
        </div>
      </div>
    );
}

export default CardFooter
