import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import NewsCard from "./NewsCard";
import NewsSkeletonCard from "./NewsSkeletonCard";
import {
  getNewsFeed,
  getNewsPreferences,
  getNewsProviderSummary,
  NEWS_TOPICS,
  updateNewsPreferences,
  setNewsTab,
} from "../../redux/actions/newsAction";

const TABS = [
  { id: "for_you", label: "For You" },
  { id: "trending", label: "Trending" },
  { id: "saved", label: "Saved" },
];

const isRenderableSavedArticle = (article = {}) => {
  const resolvedUrl =
    article.url || (String(article.articleId || "").startsWith("http") ? article.articleId : "");

  return Boolean(
    article.articleId &&
      resolvedUrl &&
      (article.title || article.snippet || article.description || article.imageUrl)
  );
};

const NewsFeed = () => {
  const dispatch = useDispatch();
  const { auth, news } = useSelector((state) => state);
  const loadMoreRef = useRef(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showSlowLoadingMessage, setShowSlowLoadingMessage] = useState(false);
  const isSavedTab = news.tab === "saved";
  const visibleArticles = isSavedTab
    ? news.savedArticles.filter(isRenderableSavedArticle)
    : news.articles;
  const selectedCategoryLabel =
    news.interests.length === 1
      ? news.interests[0]
      : news.interests.length > 1
      ? "selected categories"
      : "this selection";

  const refreshFeed = async () => {
    if (isRefreshing) return;

    setIsRefreshing(true);

    try {
      if (isSavedTab) {
        await Promise.all([
          dispatch(getNewsPreferences(auth.token)),
          new Promise((resolve) => setTimeout(resolve, 400)),
        ]);
      } else {
        await Promise.all([
          dispatch(
            getNewsFeed({
              token: auth.token,
              tab: news.tab,
              topic: news.topic,
              interests: news.interests,
              page: 1,
              append: false,
            })
          ),
          dispatch(getNewsProviderSummary(auth.token)),
          new Promise((resolve) => setTimeout(resolve, 2000)),
        ]);
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleInterestToggle = (topic) => {
    const isSelected = news.interests.includes(topic);
    const nextInterests = isSelected
      ? news.interests.filter((item) => item !== topic)
      : [...news.interests, topic];

    if (nextInterests.length === 0) return;

    dispatch(
      updateNewsPreferences({
        token: auth.token,
        interests: nextInterests,
      })
    );
  };

  useEffect(() => {
    dispatch(getNewsPreferences(auth.token));
    dispatch(getNewsProviderSummary(auth.token));
  }, [dispatch, auth.token]);

  useEffect(() => {
    if (isSavedTab) {
      dispatch(getNewsPreferences(auth.token));
      return;
    }

    dispatch(
      getNewsFeed({
        token: auth.token,
        tab: news.tab,
        topic: news.topic,
        interests: news.interests,
        page: 1,
        append: false,
      })
    );
  }, [dispatch, auth.token, news.tab, news.topic, news.interests, isSavedTab]);

  useEffect(() => {
    if (!loadMoreRef.current || isSavedTab) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0].isIntersecting &&
          !news.loading &&
          news.hasMore &&
          visibleArticles.length > 0
        ) {
          dispatch(
            getNewsFeed({
              token: auth.token,
              tab: news.tab,
              topic: news.topic,
              interests: news.interests,
              page: news.page + 1,
              append: true,
            })
          );
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [dispatch, auth.token, news, visibleArticles.length, isSavedTab]);

  useEffect(() => {
    if (!news.loading) {
      setShowSlowLoadingMessage(false);
      return undefined;
    }

    const timeoutId = setTimeout(() => {
      setShowSlowLoadingMessage(true);
    }, 3500);

    return () => clearTimeout(timeoutId);
  }, [news.loading, news.tab, news.interests, news.topic]);

  return (
    <section className="news_feed_section">
      <div className="news_feed_header">
        <div>
          <h2>News Feed</h2>
          <p>Trending headlines and shared discussion for Social HUB users.</p>
        </div>
      </div>

      {!isSavedTab && !!news.providerSummary.length && (
        <div className="news_provider_summary">
          <div className="news_provider_summary_header">
            <strong>Today's provider activity</strong>
            <span>{news.providerSummaryDate}</span>
          </div>
          <div className="news_provider_summary_list">
            {news.providerSummary.map((provider) => (
              <div key={provider.provider} className="news_provider_summary_card">
                <h6>{provider.provider}</h6>
                <strong>{provider.articleCount} fetched today</strong>
                <small>
                  {provider.availableCount > 0
                    ? `${provider.availableCount} available from source`
                    : "available count not reported"}
                </small>
                <small>{provider.cacheEntries} cache entries</small>
              </div>
            ))}
          </div>
        </div>
      )}

      {!isSavedTab && (
        <>
          <div className="news_interest_row">
            {NEWS_TOPICS.map((topic) => (
              <button
                key={topic}
                type="button"
                className={`news_chip ${news.interests.includes(topic) ? "news_chip_selected" : ""}`}
                onClick={() => handleInterestToggle(topic)}
              >
                {topic}
              </button>
            ))}
          </div>

          <div className="news_section_divider" />
        </>
      )}

      <div className="news_tabs_row">
        <div className="news_tabs">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`news_tab ${news.tab === tab.id ? "news_tab_active" : ""}`}
              onClick={() => dispatch(setNewsTab(tab.id))}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={`news_refresh_btn ${isRefreshing ? "news_refresh_btn_active" : ""}`}
          onClick={refreshFeed}
          disabled={isRefreshing}
        >
          <span className="news_refresh_btn_icon" aria-hidden="true" />
          <span>{isRefreshing ? "Refreshing" : "Refresh"}</span>
        </button>
      </div>

      <div className="news_feed_list">
        {visibleArticles.map((article, index) => (
          <NewsCard
            key={article.articleId || article.url || `${news.tab}-${index}`}
            article={article}
          />
        ))}
        {news.loading && visibleArticles.length === 0 && !showSlowLoadingMessage && (
          <>
            <NewsSkeletonCard />
            <NewsSkeletonCard />
          </>
        )}
      </div>

      {news.loading && !isSavedTab && visibleArticles.length === 0 && showSlowLoadingMessage && (
        <div className="news_empty_state">
          Loading is taking longer than expected for {selectedCategoryLabel}.
        </div>
      )}

      {news.loading && !isSavedTab && visibleArticles.length > 0 && (
        <div className="news_loading_more" aria-live="polite" aria-label="Loading more news">
          <span className="news_loading_dot" />
          <span className="news_loading_dot" />
          <span className="news_loading_dot" />
        </div>
      )}
      {!news.loading && !!news.error && (
        <div className="news_error_state">{news.error}</div>
      )}
      {!news.loading && visibleArticles.length === 0 && (
        <div className="news_empty_state">
          {news.error
            ? news.error
            : news.tab === "saved"
            ? "No usable saved news is available right now."
            : `No news fetched for ${selectedCategoryLabel} yet.`}
        </div>
      )}

      <div ref={loadMoreRef} className="news_load_more_anchor" />
    </section>
  );
};

export default NewsFeed;
