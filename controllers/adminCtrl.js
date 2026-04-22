const Posts = require("../models/postModel");
const Users = require("../models/userModel");
const Comments = require("../models/commentModel");
const AuditLog = require("../models/auditLogModel");
const Notify = require("../models/notifyModel");
const Conversation = require("../models/conversationModel");
const Message = require("../models/messageModel");
const { createAuditLog } = require("../utils/auditLogger");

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

  getManagedUsers: async (req, res) => {
    try {
      if (!ensureAdmin(req, res)) return;

      const search = String(req.query.search || "").trim();
      const searchRegex = search ? new RegExp(search, "i") : null;
      const query = searchRegex
        ? {
            $or: [
              { username: searchRegex },
              { fullname: searchRegex },
              { email: searchRegex },
            ],
          }
        : {};

      const users = await Users.find(query)
        .select("-password")
        .sort("-createdAt");

      res.json({ users });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  updateManagedUserRole: async (req, res) => {
    try {
      if (!ensureAdmin(req, res)) return;

      const { role } = req.body;
      if (!["user", "admin"].includes(role)) {
        return res.status(400).json({ msg: "Invalid role." });
      }

      if (String(req.user._id) === String(req.params.id)) {
        return res.status(400).json({ msg: "You cannot change your own admin role." });
      }

      const user = await Users.findById(req.params.id).select("-password");
      if (!user) {
        return res.status(404).json({ msg: "User not found." });
      }

      user.role = role;
      await user.save();

      await createAuditLog({
        actor: req.user._id,
        action: role === "admin" ? "promote_user_to_admin" : "demote_admin_to_user",
        entityType: "user",
        entityId: user._id,
        details: {
          username: user.username,
          updatedRole: role,
        },
        req,
      });

      res.json({ msg: "User role updated successfully.", user });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  deleteManagedUser: async (req, res) => {
    try {
      if (!ensureAdmin(req, res)) return;

      if (String(req.user._id) === String(req.params.id)) {
        return res.status(400).json({ msg: "You cannot delete your own account." });
      }

      const user = await Users.findById(req.params.id).select("-password");
      if (!user) {
        return res.status(404).json({ msg: "User not found." });
      }

      const userPosts = await Posts.find({ user: user._id }).select("_id comments");
      const userPostIds = userPosts.map((post) => post._id);
      const userCommentIds = userPosts.flatMap((post) => post.comments);

      await Comments.deleteMany({
        $or: [{ user: user._id }, { postId: { $in: userPostIds } }, { _id: { $in: userCommentIds } }],
      });

      await Posts.deleteMany({ user: user._id });

      await Posts.updateMany(
        {},
        {
          $pull: {
            likes: user._id,
            reports: user._id,
            comments: { $in: userCommentIds },
          },
        }
      );

      await Users.updateMany(
        {},
        {
          $pull: {
            followers: user._id,
            following: user._id,
          },
        }
      );

      await Notify.deleteMany({
        $or: [{ user: user._id }, { recipients: user._id }],
      });

      await Message.deleteMany({
        $or: [{ sender: user._id }, { recipient: user._id }],
      });

      await Conversation.deleteMany({
        recipients: user._id,
      });

      await Users.findByIdAndDelete(user._id);

      await createAuditLog({
        actor: req.user._id,
        action: "delete_user",
        entityType: "user",
        entityId: user._id,
        details: {
          username: user.username,
          role: user.role,
        },
        req,
      });

      res.json({ msg: "User deleted successfully.", userId: String(user._id) });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },
};

module.exports = adminCtrl;
