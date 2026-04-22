import React, { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";

const QUIZ_TOPICS = ["politics", "business", "tech", "sports", "science", "health", "entertainment"];

const inferTopic = (article = {}) => {
  const normalizedTopic = String(article.topic || article.categories?.[0] || "").toLowerCase();
  if (QUIZ_TOPICS.includes(normalizedTopic)) {
    return normalizedTopic;
  }

  const text = `${article.title || ""} ${article.snippet || ""} ${article.source || ""}`.toLowerCase();
  const rules = [
    { topic: "tech", words: ["tech", "ai", "startup", "software", "apple", "google", "microsoft"] },
    { topic: "business", words: ["market", "stocks", "economy", "business", "trade", "bank", "finance"] },
    { topic: "sports", words: ["match", "cricket", "football", "sports", "tournament", "ipl", "player"] },
    { topic: "politics", words: ["election", "government", "minister", "parliament", "policy", "court", "party"] },
    { topic: "science", words: ["research", "space", "science", "nasa", "study", "scientist"] },
    { topic: "health", words: ["health", "hospital", "medical", "disease", "virus", "wellness"] },
    { topic: "entertainment", words: ["movie", "film", "actor", "actress", "bollywood", "series", "music"] },
  ];

  const match = rules.find((rule) => rule.words.some((word) => text.includes(word)));
  return match?.topic || "politics";
};

const rotateOptions = (answer, seed) => {
  const distractors = QUIZ_TOPICS.filter((topic) => topic !== answer);
  const startIndex = seed % distractors.length;
  const rotated = [...distractors.slice(startIndex), ...distractors.slice(0, startIndex)];
  return [answer, ...rotated.slice(0, 3)].sort();
};

const buildQuestionSet = (articles = []) =>
  articles
    .filter((article) => article.title)
    .map((article, index) => {
      const answer = inferTopic(article);

      return {
        id: article.articleId || article.url || `${article.title}-${index}`,
        headline: article.title,
        answer,
        source: article.source || "News source",
        options: rotateOptions(answer, index),
      };
    });

const QuizShell = ({ headerLabel, children }) => (
  <div className="news_quiz_widget news_quiz_widget_animated inner-shadow">
    <div className="news_quiz_orb news_quiz_orb_one" />
    <div className="news_quiz_orb news_quiz_orb_two" />
    <div className="news_quiz_content">
      <div className="news_widget_header">
        <h5>Current Affairs Quiz</h5>
        <span>{headerLabel}</span>
      </div>
      {children}
    </div>
  </div>
);

const NewsQuizWidget = () => {
  const { news } = useSelector((state) => state);
  const [selected, setSelected] = useState("");
  const [questionIndex, setQuestionIndex] = useState(0);

  const articles = useMemo(
    () => news.articles.filter((article) => article.title),
    [news.articles]
  );

  const questionSet = useMemo(() => buildQuestionSet(articles), [articles]);
  const question = questionSet.length > 0 ? questionSet[questionIndex % questionSet.length] : null;

  useEffect(() => {
    setSelected("");
    setQuestionIndex((prev) => {
      if (questionSet.length === 0) return 0;
      return prev >= questionSet.length ? 0 : prev;
    });
  }, [questionSet.length]);

  const handleNext = () => {
    if (questionSet.length <= 1) {
      setSelected("");
      return;
    }

    setSelected("");
    setQuestionIndex((prev) => (prev + 1) % questionSet.length);
  };

  if (news.loading && news.articles.length === 0) {
    return (
      <QuizShell headerLabel="Preparing questions">
        <p className="news_widget_empty">Loading today&apos;s headlines for the quiz...</p>
      </QuizShell>
    );
  }

  if (!question) {
    return (
      <QuizShell headerLabel="Loads from live headlines">
        <p className="news_widget_empty">News headlines are not available yet, so the quiz cannot build a question right now.</p>
      </QuizShell>
    );
  }

  const isCorrect = selected && selected === question.answer;

  return (
    <QuizShell headerLabel={question.source}>
      <p className="news_quiz_prompt">Which topic best matches this headline?</p>
      <div className="news_quiz_headline">{question.headline}</div>
      <div className="news_quiz_counter">
        Article {questionIndex + 1} of {questionSet.length}
      </div>

      <div className="news_quiz_options">
        {question.options.map((option) => (
          <button
            key={`${question.id}-${option}`}
            type="button"
            className={`news_quiz_option ${
              selected === option ? "news_quiz_option_selected" : ""
            }`}
            onClick={() => setSelected(option)}
          >
            {option}
          </button>
        ))}
      </div>

      {selected && (
        <div className={`news_quiz_result ${isCorrect ? "correct" : "wrong"}`}>
          {isCorrect ? "Correct. You're tracking the news well." : `Answer: ${question.answer}`}
        </div>
      )}

      <div className="news_quiz_actions">
        <button type="button" className="news_quiz_next" onClick={handleNext}>
          Next question
        </button>
      </div>
    </QuizShell>
  );
};

export default NewsQuizWidget;
