export const testModels = [
  {
    name: "User",
    properties: [
      {
        name: "id",
        type: "String",
        required: true,
        unique: true,
        default: "uuid",
      },
      {
        name: "username",
        type: "String",
        required: true,
        unique: true,
        minLength: 3,
        maxLength: 30,
        match: "^[a-zA-Z0-9_]+$",
      },
      {
        name: "email",
        type: "String",
        required: true,
        unique: true,
      },
      {
        name: "password",
        type: "String",
        required: true,
      },
      {
        name: "firstName",
        type: "String",
      },
      {
        name: "lastName",
        type: "String",
      },
      {
        name: "displayName",
        type: "String",
      },
      {
        name: "bio",
        type: "String",
        maxLength: 500,
      },
      {
        name: "profilePictureUrl",
        type: "String",
      },
      {
        name: "coverPhotoUrl",
        type: "String",
      },
      {
        name: "dateOfBirth",
        type: "Date",
      },
      {
        name: "location",
        type: "String",
      },
      {
        name: "websiteUrl",
        type: "String",
      },
      {
        name: "phoneNumber",
        type: "String",
      },
      {
        name: "verificationStatus",
        type: "Boolean",
        default: false,
      },
      {
        name: "privacySettings",
        type: "String",
        enum: ["public", "friends", "private"],
        default: "public",
      },
      {
        name: "activeStatus",
        type: "Boolean",
        default: true,
      },
      {
        name: "banStatus",
        type: "Boolean",
        default: false,
      },
      {
        name: "lastActivity",
        type: "Date",
      },
    ],
    options: {
      timestamps: true,
    },
  },
  {
    name: "UserSettings",
    properties: [
      {
        name: "userId",
        type: "Reference",
        required: true,
        unique: true,
        reference: "User",
      },
      {
        name: "emailNotifications",
        type: "Boolean",
        default: true,
      },
      {
        name: "pushNotifications",
        type: "Boolean",
        default: true,
      },
      {
        name: "smsNotifications",
        type: "Boolean",
        default: false,
      },
      {
        name: "postVisibility",
        type: "String",
        enum: ["public", "friends", "private"],
        default: "public",
      },
      {
        name: "profileVisibility",
        type: "String",
        enum: ["public", "friends", "private"],
        default: "public",
      },
      {
        name: "followerListVisibility",
        type: "String",
        enum: ["public", "friends", "private"],
        default: "friends",
      },
      {
        name: "allowTagging",
        type: "Boolean",
        default: true,
      },
      {
        name: "allowMentions",
        type: "Boolean",
        default: true,
      },
      {
        name: "twoFactorAuth",
        type: "Boolean",
        default: false,
      },
      {
        name: "language",
        type: "String",
        default: "en",
      },
      {
        name: "timezone",
        type: "String",
        default: "UTC",
      },
      {
        name: "uiTheme",
        type: "String",
        enum: ["light", "dark", "auto"],
        default: "auto",
      },
    ],
    options: {
      timestamps: true,
    },
  },
  {
    name: "Post",
    properties: [
      {
        name: "id",
        type: "String",
        required: true,
        unique: true,
        default: "uuid",
      },
      {
        name: "userId",
        type: "Reference",
        required: true,
        reference: "User",
      },
      {
        name: "content",
        type: "String",
        maxLength: 5000,
      },
      {
        name: "contentType",
        type: "String",
        enum: ["text", "image", "video", "link"],
        default: "text",
      },
      {
        name: "visibility",
        type: "String",
        enum: ["public", "friends", "private"],
        default: "public",
      },
      {
        name: "editStatus",
        type: "Boolean",
        default: false,
      },
      {
        name: "pinStatus",
        type: "Boolean",
        default: false,
      },
      {
        name: "locationTag",
        type: "String",
      },
      {
        name: "hashtags",
        type: "String",
        isArray: true,
      },
      {
        name: "userMentions",
        type: "Reference",
        isArray: true,
        reference: "User",
      },
      {
        name: "replyTo",
        type: "Reference",
        reference: "Post",
      },
      {
        name: "repostFrom",
        type: "Reference",
        reference: "Post",
      },
      {
        name: "likesCount",
        type: "Number",
        default: 0,
        min: 0,
      },
      {
        name: "commentsCount",
        type: "Number",
        default: 0,
        min: 0,
      },
      {
        name: "repostsCount",
        type: "Number",
        default: 0,
        min: 0,
      },
      {
        name: "viewsCount",
        type: "Number",
        default: 0,
        min: 0,
      },
    ],
    options: {
      timestamps: true,
    },
  },
  {
    name: "Media",
    properties: [
      {
        name: "postId",
        type: "Reference",
        required: true,
        reference: "Post",
      },
      {
        name: "fileUrl",
        type: "String",
        required: true,
      },
      {
        name: "thumbnailUrl",
        type: "String",
      },
      {
        name: "fileSize",
        type: "Number",
      },
      {
        name: "mediaType",
        type: "String",
        enum: ["image", "video", "audio", "document"],
      },
      {
        name: "altText",
        type: "String",
        maxLength: 200,
      },
    ],
    options: {
      timestamps: true,
    },
  },
  {
    name: "Comment",
    properties: [
      {
        name: "postId",
        type: "Reference",
        required: true,
        reference: "Post",
      },
      {
        name: "userId",
        type: "Reference",
        required: true,
        reference: "User",
      },
      {
        name: "content",
        type: "String",
        maxLength: 1000,
      },
      {
        name: "userMentions",
        type: "Reference",
        isArray: true,
        reference: "User",
      },
      {
        name: "parentCommentId",
        type: "Reference",
        reference: "Comment",
      },
      {
        name: "editStatus",
        type: "Boolean",
        default: false,
      },
      {
        name: "likesCount",
        type: "Number",
        default: 0,
      },
      {
        name: "repliesCount",
        type: "Number",
        default: 0,
      },
    ],
    options: {
      timestamps: true,
    },
  },
  {
    name: "Follow",
    properties: [
      {
        name: "followerId",
        type: "Reference",
        required: true,
        reference: "User",
      },
      {
        name: "followingId",
        type: "Reference",
        required: true,
        reference: "User",
      },
      {
        name: "status",
        type: "String",
        enum: ["pending", "accepted", "blocked"],
        default: "accepted",
      },
    ],
    options: {
      timestamps: true,
    },
  },
  {
    name: "Like",
    properties: [
      {
        name: "userId",
        type: "Reference",
        required: true,
        reference: "User",
      },
      {
        name: "likeableType",
        type: "String",
        enum: ["Post", "Comment"],
        required: true,
      },
      {
        name: "likeableId",
        type: "Reference",
        required: true,
      },
    ],
    options: {
      timestamps: true,
    },
  },
  {
    name: "Block",
    properties: [
      {
        name: "blockerId",
        type: "Reference",
        required: true,
        reference: "User",
      },
      {
        name: "blockedId",
        type: "Reference",
        required: true,
        reference: "User",
      },
      {
        name: "reason",
        type: "String",
        maxLength: 200,
      },
    ],
    options: {
      timestamps: true,
    },
  },
  {
    name: "Conversation",
    properties: [
      {
        name: "conversationType",
        type: "String",
        enum: ["direct", "group"],
        default: "direct",
      },
      {
        name: "title",
        type: "String",
      },
      {
        name: "description",
        type: "String",
      },
      {
        name: "creatorId",
        type: "Reference",
        reference: "User",
      },
      {
        name: "activeStatus",
        type: "Boolean",
        default: true,
      },
      {
        name: "lastMessageTime",
        type: "Date",
      },
    ],
    options: {
      timestamps: true,
    },
  },
  {
    name: "ConversationParticipant",
    properties: [
      {
        name: "conversationId",
        type: "Reference",
        required: true,
        reference: "Conversation",
      },
      {
        name: "userId",
        type: "Reference",
        required: true,
        reference: "User",
      },
      {
        name: "role",
        type: "String",
        enum: ["member", "admin"],
        default: "member",
      },
      {
        name: "muteStatus",
        type: "Boolean",
        default: false,
      },
      {
        name: "lastRead",
        type: "Date",
      },
    ],
    options: {
      timestamps: true,
    },
  },
  {
    name: "Message",
    properties: [
      {
        name: "conversationId",
        type: "Reference",
        required: true,
        reference: "Conversation",
      },
      {
        name: "senderId",
        type: "Reference",
        required: true,
        reference: "User",
      },
      {
        name: "messageType",
        type: "String",
        enum: ["text", "image", "video", "file", "system"],
        default: "text",
      },
      {
        name: "content",
        type: "String",
        maxLength: 2000,
      },
      {
        name: "replyTo",
        type: "Reference",
        reference: "Message",
      },
      {
        name: "editStatus",
        type: "Boolean",
        default: false,
      },
      {
        name: "deleted",
        type: "Boolean",
        default: false,
      },
    ],
    options: {
      timestamps: true,
    },
  },
  {
    name: "MessageMedia",
    properties: [
      {
        name: "messageId",
        type: "Reference",
        required: true,
        reference: "Message",
      },
      {
        name: "fileUrl",
        type: "String",
        required: true,
      },
      {
        name: "originalFilename",
        type: "String",
      },
      {
        name: "fileSize",
        type: "Number",
      },
      {
        name: "mimeType",
        type: "String",
      },
    ],
    options: {
      timestamps: true,
    },
  },
  {
    name: "Hashtag",
    properties: [
      {
        name: "name",
        type: "String",
        required: true,
        unique: true,
        minLength: 1,
        maxLength: 50,
      },
      {
        name: "displayName",
        type: "String",
      },
      {
        name: "description",
        type: "String",
      },
      {
        name: "postsCount",
        type: "Number",
        default: 0,
      },
      {
        name: "followersCount",
        type: "Number",
        default: 0,
      },
      {
        name: "trendingStatus",
        type: "Boolean",
        default: false,
      },
    ],
    options: {
      timestamps: true,
    },
  },
  {
    name: "HashtagFollow",
    properties: [
      {
        name: "userId",
        type: "Reference",
        required: true,
        reference: "User",
      },
      {
        name: "hashtagId",
        type: "Reference",
        required: true,
        reference: "Hashtag",
      },
    ],
    options: {
      timestamps: true,
    },
  },
  {
    name: "Trending",
    properties: [
      {
        name: "trendingType",
        type: "String",
        enum: ["hashtag", "user", "post"],
        required: true,
      },
      {
        name: "trendingId",
        type: "Reference",
        required: true,
      },
      {
        name: "score",
        type: "Number",
        default: 0,
      },
      {
        name: "expiration",
        type: "Date",
      },
    ],
    options: {
      timestamps: true,
    },
  },
  {
    name: "Notification",
    properties: [
      {
        name: "recipientId",
        type: "Reference",
        required: true,
        reference: "User",
      },
      {
        name: "notificationType",
        type: "String",
        enum: ["like", "comment", "follow", "mention", "message"],
        required: true,
      },
      {
        name: "title",
        type: "String",
      },
      {
        name: "messageContent",
        type: "String",
      },
      {
        name: "additionalData",
        type: "String",
      },
      {
        name: "actorId",
        type: "Reference",
        reference: "User",
      },
      {
        name: "entityType",
        type: "String",
      },
      {
        name: "entityId",
        type: "Reference",
      },
      {
        name: "readStatus",
        type: "Boolean",
        default: false,
      },
      {
        name: "sentStatus",
        type: "Boolean",
        default: false,
      },
      {
        name: "priority",
        type: "String",
        enum: ["high", "medium", "low"],
        default: "medium",
      },
    ],
    options: {
      timestamps: true,
    },
  },
  {
    name: "Report",
    properties: [
      {
        name: "reportType",
        type: "String",
        enum: ["user", "post", "comment", "message"],
        required: true,
      },
      {
        name: "reportedId",
        type: "Reference",
        required: true,
      },
      {
        name: "reason",
        type: "String",
        enum: ["spam", "harassment", "inappropriate", "copyright", "other"],
        required: true,
      },
      {
        name: "status",
        type: "String",
        enum: ["pending", "reviewing", "resolved", "dismissed"],
        default: "pending",
      },
      {
        name: "reporterId",
        type: "Reference",
        reference: "User",
      },
      {
        name: "reviewingAdminId",
        type: "Reference",
        reference: "User",
      },
      {
        name: "resolutionDetails",
        type: "String",
      },
    ],
    options: {
      timestamps: true,
    },
  },
  {
    name: "AdminAction",
    properties: [
      {
        name: "actionType",
        type: "String",
        enum: ["ban", "unban", "delete", "warn", "verify"],
        required: true,
      },
      {
        name: "targetType",
        type: "String",
        enum: ["user", "post", "comment", "message"],
        required: true,
      },
      {
        name: "targetId",
        type: "Reference",
        required: true,
      },
      {
        name: "adminId",
        type: "Reference",
        reference: "User",
      },
      {
        name: "reason",
        type: "String",
      },
      {
        name: "duration",
        type: "Number",
      },
      {
        name: "metadata",
        type: "String",
      },
    ],
    options: {
      timestamps: true,
    },
  },
  {
    name: "UserActivity",
    properties: [
      {
        name: "userId",
        type: "Reference",
        required: true,
        reference: "User",
      },
      {
        name: "activityType",
        type: "String",
        enum: ["login", "logout", "postCreation", "engagementActions"],
        required: true,
      },
      {
        name: "ipAddress",
        type: "String",
      },
      {
        name: "userAgent",
        type: "String",
      },
      {
        name: "platform",
        type: "String",
      },
    ],
    options: {
      timestamps: true,
    },
  },
  {
    name: "PostAnalytics",
    properties: [
      {
        name: "postId",
        type: "Reference",
        required: true,
        reference: "Post",
      },
      {
        name: "date",
        type: "Date",
        required: true,
      },
      {
        name: "views",
        type: "Number",
        default: 0,
      },
      {
        name: "likes",
        type: "Number",
        default: 0,
      },
      {
        name: "comments",
        type: "Number",
        default: 0,
      },
      {
        name: "reposts",
        type: "Number",
        default: 0,
      },
      {
        name: "reach",
        type: "Number",
        default: 0,
      },
    ],
    options: {
      timestamps: true,
    },
  },
];
