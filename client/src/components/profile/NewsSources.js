import React, { useEffect } from "react";
import { useSelector } from "react-redux";
import {
  getNewsPreferences,
  toggleNewsSourceFollow,
  toggleNewsSourceMute,
} from "../../redux/actions/newsAction";

const NewsSources = ({ auth, dispatch }) => {
  const { news } = useSelector((state) => state);

  useEffect(() => {
    dispatch(getNewsPreferences(auth.token));
  }, [dispatch, auth.token]);

  return (
    <div className="profile_news_preferences_shell">
      <div className="profile_news_preferences">
      <div className="profile_news_preferences_section">
        <div className="profile_news_preferences_header">
          <h5>Followed Sources</h5>
          <span>{news.followedSources.length}</span>
        </div>
        {news.followedSources.length > 0 ? (
          <div className="profile_news_preferences_list">
            {news.followedSources.map((source) => (
              <div key={source} className="profile_news_preferences_item">
                <span>{source}</span>
                <button
                  type="button"
                  className="btn-1 outer-shadow hover-in-shadow"
                  onClick={() => dispatch(toggleNewsSourceFollow({ token: auth.token, source }))}
                >
                  Unfollow
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="profile_news_preferences_empty">No followed news sources yet.</p>
        )}
      </div>

      <div className="profile_news_preferences_section">
        <div className="profile_news_preferences_header">
          <h5>Muted Sources</h5>
          <span>{news.mutedSources.length}</span>
        </div>
        {news.mutedSources.length > 0 ? (
          <div className="profile_news_preferences_list">
            {news.mutedSources.map((source) => (
              <div key={source} className="profile_news_preferences_item">
                <span>{source}</span>
                <button
                  type="button"
                  className="btn-1 outer-shadow hover-in-shadow"
                  onClick={() => dispatch(toggleNewsSourceMute({ token: auth.token, source }))}
                >
                  Unmute
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="profile_news_preferences_empty">No muted news sources yet.</p>
        )}
      </div>
      </div>
    </div>
  );
};

export default NewsSources;
