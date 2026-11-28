import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  sender: {
    type: String,
    enum: ['user', 'assistant'],
    required: true,
  },
  text: {
    type: String,
    required: true,
  },
  time: {
    type: String,
    default: () =>
      new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }),
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

const chatSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      default: 'New Chat',
      trim: true,
    },
    messages: [messageSchema],
    userRequestCount: {
      type: Number,
      default: 0,
      min: 0,
      max: 50,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Virtual for Context Percentage (based on 50 user requests limit)
chatSessionSchema.virtual('contextPercentage').get(function () {
  return Math.min(100, Math.round(((this.userRequestCount || 0) / 50) * 100));
});

chatSessionSchema.set('toJSON', { virtuals: true });
chatSessionSchema.set('toObject', { virtuals: true });

const ChatSession = mongoose.model('ChatSession', chatSessionSchema);

export default ChatSession;
