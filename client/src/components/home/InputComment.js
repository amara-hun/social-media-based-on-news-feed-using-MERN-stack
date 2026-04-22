import React, { useState } from 'react';
import { useDispatch, useSelector } from "react-redux";
import { createComment } from '../../redux/actions/commentAction';
import Icons from '../Icons';

const InputComment = ({ children, post, onReply, setOnReply }) => {
  const [content, setContent] = useState("");

  const { auth, socket, theme } = useSelector((state) => state);
  const dispatch = useDispatch();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!content.trim()){
      if(setOnReply){return setOnReply(false)}
      return;
    }

    setContent("");

    const newComment = {
      content,
      likes: [],
      user: auth.user,
      createdAt: new Date().toISOString(),
      reply: onReply && onReply.commentId,
      tag: onReply && onReply.user
    };
    dispatch(createComment({ post, newComment, auth, socket }));
    if (setOnReply) {
      return setOnReply(false);
    }
  };

  return (
    <form className="card-footer comment_input post_comment_input" onSubmit={handleSubmit}>
      {children}
      <input
        type="text"
        placeholder="Add a comment..."
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />
      <Icons
        setContent={setContent}
        content={content}
        theme={theme}
        disableThemeFilter
      />
      <button type="submit" className="postBtn post_comment_submit">
        Post
      </button>
    </form>
  );
};

export default InputComment;
