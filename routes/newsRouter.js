const router = require("express").Router();
const auth = require("../middleware/auth");
const newsCtrl = require("../controllers/newsCtrl");

router.get("/news", auth, newsCtrl.getFeed);
router.get("/news/providers", auth, newsCtrl.getProviderSummary);
router.get("/news/preferences", auth, newsCtrl.getPreferences);
router.patch("/news/preferences", auth, newsCtrl.updatePreferences);
router.post("/news/save", auth, newsCtrl.saveArticle);
router.patch("/news/unsave", auth, newsCtrl.unsaveArticle);
router.patch("/news/folder", auth, newsCtrl.updateBookmarkFolder);
router.patch("/news/hide", auth, newsCtrl.hideArticle);
router.patch("/news/like", auth, newsCtrl.toggleArticleLike);
router.patch("/news/reaction", auth, newsCtrl.toggleArticleReaction);
router.patch("/news/source/follow", auth, newsCtrl.toggleSourceFollow);
router.patch("/news/source/mute", auth, newsCtrl.toggleSourceMute);
router.post("/news/read", auth, newsCtrl.trackRead);
router.post("/news/share", auth, newsCtrl.shareAsPost);
router.get("/news/comments", auth, newsCtrl.getComments);
router.post("/news/comments", auth, newsCtrl.createComment);
router.patch("/news/comments/:id/like", auth, newsCtrl.toggleCommentLike);
router.patch("/news/comments/:id/reaction", auth, newsCtrl.toggleCommentReaction);
router.patch("/news/comments/:id/report", auth, newsCtrl.reportComment);

module.exports = router;
