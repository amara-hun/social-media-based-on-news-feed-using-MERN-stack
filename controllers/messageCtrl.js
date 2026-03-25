const mongoose = require('mongoose');
const Conversations = require('../models/conversationModel');
const Messages = require('../models/messageModel');

const buildConversationPreview = async (conversationId) => {
  const latestMessage = await Messages.findOne({
    conversation: conversationId,
    isUnsent: false,
  }).sort("-createdAt");

  if (!latestMessage) {
    return {
      text: "",
      media: [],
    };
  }

  return {
    text: latestMessage.text,
    media: latestMessage.media,
  };
};


class APIfeatures {
  constructor(query, queryString) {
    this.query = query;
    this.queryString = queryString;
  }

  paginating() {
    const page = this.queryString.page * 1 || 1;
    const limit = this.queryString.limit * 1 || 9;
    const skip = (page - 1) * limit;
    this.query = this.query.skip(skip).limit(limit);
    return this;
  }
}


const messageCtrl = {
  createMessage: async (req, res) => {
    try {
      const { recipient, text, media } = req.body;
      if (!recipient || !mongoose.Types.ObjectId.isValid(recipient)) {
        return res.status(400).json({ msg: 'Invalid recipient.' });
      }
      if ((!text.trim()) && media.length === 0) return;

      const newConversation = await Conversations.findOneAndUpdate(
        {
          $or: [
            { recipients: [req.user._id, recipient] },
            { recipients: [recipient, req.user._id] },
          ],
        },
        {
          recipients: [req.user._id, recipient],
          text,
          media,
        },
        { new: true, upsert: true }
      );

      const newMessage = new Messages({
        conversation: newConversation._id,
        sender: req.user._id,
        recipient,
        text,
        media,
      });

      await newMessage.save();
      const populatedMessage = await Messages.findById(newMessage._id);
      res.json({
        msg: "Created.",
        message: populatedMessage,
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  getConversations: async (req, res) => {
    try {
      const features = new APIfeatures(
        Conversations.find({
          recipients: req.user._id,
        }),
        req.query
      ).paginating();

      const conversations = await features.query
        .sort("-updatedAt")
        .populate("recipients", "avatar username fullname");

      res.json({
        conversations,
        result: conversations.length,
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  getMessages: async (req, res) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({ msg: 'Invalid conversation user.' });
      }

      const features = new APIfeatures(
        Messages.find({
          $or: [
            { sender: req.user._id, recipient: req.params.id },
            { sender: req.params.id, recipient: req.user._id },
          ],
        }),
        req.query
      ).paginating();

      const messages = await features.query
        .sort("-createdAt");

      res.json({
        messages: messages.filter(
          (message) =>
            !message.deletedFor.some(
              (userId) => userId.toString() === req.user._id.toString()
            )
        ),
        result: messages.length,
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  addReaction: async (req, res) => {
    try {
      const { emoji } = req.body;
      if (!emoji) return res.status(400).json({ msg: "Reaction is required." });

      const message = await Messages.findById(req.params.id);
      if (!message) return res.status(404).json({ msg: "Message not found." });

      const existingReaction = message.reactions.find(
        (item) => item.user.toString() === req.user._id.toString()
      );

      if (existingReaction) {
        existingReaction.emoji = emoji;
      } else {
        message.reactions.push({ user: req.user._id, emoji });
      }

      await message.save();
      res.json({
        msg: "Reaction updated.",
        message,
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  markSeen: async (req, res) => {
    try {
      const message = await Messages.findById(req.params.id);
      if (!message) return res.status(404).json({ msg: "Message not found." });

      if (message.recipient.toString() !== req.user._id.toString()) {
        return res.status(403).json({ msg: "Not allowed to mark this message as seen." });
      }

      const seenRecord = message.seenBy.find(
        (item) => item.user.toString() === req.user._id.toString()
      );

      if (!seenRecord) {
        message.seenBy.push({ user: req.user._id, seenAt: new Date() });
        await message.save();
      }

      res.json({
        msg: "Message seen.",
        message,
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  deleteForMe: async (req, res) => {
    try {
      const message = await Messages.findById(req.params.id);
      if (!message) return res.status(404).json({ msg: "Message not found." });

      const isParticipant =
        message.sender.toString() === req.user._id.toString() ||
        message.recipient.toString() === req.user._id.toString();

      if (!isParticipant) {
        return res.status(403).json({ msg: "Not allowed to modify this message." });
      }

      const alreadyDeleted = message.deletedFor.some(
        (userId) => userId.toString() === req.user._id.toString()
      );

      if (!alreadyDeleted) {
        message.deletedFor.push(req.user._id);
        await message.save();
      }

      res.json({
        msg: "Message removed from your inbox.",
        messageId: message._id,
        userId: req.user._id,
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  unsendMessage: async (req, res) => {
    try {
      const message = await Messages.findById(req.params.id);
      if (!message) return res.status(404).json({ msg: "Message not found." });

      if (message.sender.toString() !== req.user._id.toString()) {
        return res.status(403).json({ msg: "Only the sender can unsend this message." });
      }

      message.text = "";
      message.media = [];
      message.reactions = [];
      message.isUnsent = true;
      message.unsentAt = new Date();
      await message.save();

      const preview = await buildConversationPreview(message.conversation);
      await Conversations.findByIdAndUpdate(message.conversation, preview);

      res.json({
        msg: "Message unsent.",
        message,
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },
};

module.exports = messageCtrl;
