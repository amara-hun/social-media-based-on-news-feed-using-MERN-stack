import React, { useState } from 'react'
import Carousel from '../../Carousel';

const CardBody = ({ post }) => {
  const [readMore, setReadMore] = useState();
  return (
    <div className="card_body post_feed_body">
      <div className="card_body-content post_feed_content">
        <span>
          {post.content.length < 60
            ? post.content
            : readMore
            ? post.content + " "
            : post.content.slice(0, 60) + "  ..."}
        </span>
        {post.content.length > 60 && (
          <span className="readMore" onClick={() => setReadMore(!readMore)}>
            {readMore ? "Hide Content" : "Read More"}
          </span>
        )}
      </div>
      {post.images.length > 0 && (
        <div className="post_feed_media">
          <Carousel images={post.images} id={post._id} />
        </div>
      )}
    </div>
  );
};

export default CardBody
