const router = require("express").Router();
const auth = require("../middleware/auth");
const messageCtrl = require("../controllers/messageCtrl");

router.post("/message", auth, messageCtrl.createMessage);

router.get("/conversations", auth, messageCtrl.getConversations);

router.get("/message/:id", auth, messageCtrl.getMessages);
router.patch("/message/:id/reaction", auth, messageCtrl.addReaction);
router.patch("/message/:id/seen", auth, messageCtrl.markSeen);
router.patch("/message/:id/delete-for-me", auth, messageCtrl.deleteForMe);
router.delete("/message/:id", auth, messageCtrl.unsendMessage);


module.exports = router;
