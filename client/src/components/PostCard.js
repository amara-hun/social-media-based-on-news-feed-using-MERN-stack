import React, { useState } from 'react';
import { useSelector } from "react-redux";
import CardBody from "./home/post_card/CardBody";
import CardFooter from "./home/post_card/CardFooter";
import CardHeader from "./home/post_card/CardHeader";
import Comments from './home/Comments';
import InputComment from "./home/InputComment";
import ShareModal from "./ShareModal";


const PostCard = ({ post }) => {
  const { theme } = useSelector((state) => state);
  const [isShare, setIsShare] = useState(false);

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/post/${post._id}`
      : `/post/${post._id}`;

  return (
    <div className="card my-3 outer-shadow post_feed_card">
      <div className="post_feed_shell">
        <CardHeader post={post} />
        <CardBody post={post} />
        <CardFooter post={post} onShare={() => setIsShare(true)} />
        <Comments post={post} />
        <InputComment post={post} />
      </div>

      {isShare && (
        <ShareModal
          url={shareUrl}
          theme={theme}
          setIsShare={setIsShare}
        />
      )}
    </div>
  );
};

export default PostCard
