const Posts = require("../models/postModel");
const Users = require("../models/userModel");
const Comments = require("../models/commentModel");
const AuditLog = require("../models/auditLogModel");
const { createAuditLog } = require("../utils/auditLogger");
const { post } = require("../routes/adminRouter");

const ensureAdmin = (req, res) => {
  if (req.user.role !== "admin") {
    res.status(403).json({ msg: "Admin access denied." });
    return false;
  }

  return true;
};

const adminCtrl = {
  getTotalUsers: async (req, res) => {
    try {
      if (!ensureAdmin(req, res)) return;
      const users = await Users.find();
      const total_users = users.length;
      res.json({ total_users });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  getTotalPosts: async (req, res) => {
    try {
      if (!ensureAdmin(req, res)) return;
      const posts = await Posts.find();
      const total_posts = posts.length;
      res.json({ total_posts });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  getTotalComments: async (req, res) => {
    try {
      if (!ensureAdmin(req, res)) return;
      const comments = await Comments.find();
      const total_comments = comments.length;
      res.json({ total_comments });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  getTotalLikes: async (req, res) => {
    try {
      if (!ensureAdmin(req, res)) return;
      const posts = await Posts.find();
      let total_likes = 0;
      await posts.map((post) => (total_likes += post.likes.length));
      res.json({ total_likes });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  getTotalSpamPosts: async (req, res) => {
    try {
      if (!ensureAdmin(req, res)) return;
      const posts = await Posts.find();
      
      const reportedPosts = await posts.filter(post => post.reports.length>2);
      const total_spam_posts = reportedPosts.length;
      res.json({ total_spam_posts });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  getSpamPosts: async (req, res) => {
    try {
      if (!ensureAdmin(req, res)) return;
      const posts = await Posts.find()
        .select("user createdAt reports content")
        .populate({ path: "user", select: "username avatar email" });
      const spamPosts = posts.filter((post) => post.reports.length > 1);
      
      res.json({ spamPosts });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  deleteSpamPost: async (req, res) => {
    try {
      if (!ensureAdmin(req, res)) return;
      const post = await Posts.findOneAndDelete({
        _id: req.params.id,
      });

      await Comments.deleteMany({ _id: { $in: post.comments } });

      await createAuditLog({
        actor: req.user._id,
        action: "delete_spam_post",
        entityType: "post",
        entityId: post._id,
        details: {
          postOwner: post.user,
          reportsCount: post.reports.length,
        },
        req,
      });

      res.json({ msg: "Post deleted successfully." });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  getAuditLogs: async (req, res) => {
    try {
      if (!ensureAdmin(req, res)) return;

      const logs = await AuditLog.find()
        .sort("-createdAt")
        .limit(100)
        .populate("actor", "username avatar role");

      res.json({ logs });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },
};

module.exports = adminCtrl;
