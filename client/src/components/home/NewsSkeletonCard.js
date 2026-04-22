import React from "react";

const NewsSkeletonCard = () => (
  <div className="news_card news_card_skeleton">
    <div className="news_skeleton_image shimmer" />
    <div className="news_card_body">
      <div className="news_skeleton_line shimmer short" />
      <div className="news_skeleton_line shimmer" />
      <div className="news_skeleton_line shimmer medium" />
      <div className="news_skeleton_line shimmer" />
      <div className="news_skeleton_line shimmer short" />
    </div>
  </div>
);

export default NewsSkeletonCard;
