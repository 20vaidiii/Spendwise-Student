
const mongoose = require("mongoose");

const studentAnnouncementReadSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    announcementId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Announcement",
      required: true,
    },

    readAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// One student can have only one read record per announcement.
studentAnnouncementReadSchema.index(
  { userId: 1, announcementId: 1 },
  { unique: true }
);

module.exports = mongoose.model(
  "StudentAnnouncementRead",
  studentAnnouncementReadSchema
);
