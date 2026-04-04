export const TEST_PROMPT =
`
# Social Media Application Data Model - Development Requirements

## Project Overview
Design and implement a comprehensive data model for a modern social media platform that supports user-generated content, real-time interactions, messaging, content discovery, and administrative features. The data model must be scalable, secure, and optimized for high-performance operations.

## Core Requirements

### 1. User Management System
Design a robust user management system that handles:

**User Entity Requirements:**
- Implement a User model with UUID as primary identifier for enhanced security and scalability
- Include essential profile fields: username (unique, 3-30 characters, alphanumeric with underscores), email (unique, validated), encrypted password storage
- Support personal information: first name, last name, optional display name, biography (max 500 characters), profile picture URL, cover photo URL
- Include optional demographic data: date of birth (minimum age 13), location, website URL, phone number
- Implement account status flags: verification status, privacy settings (public/private), active status, ban status
- Track temporal data: last activity timestamp, account creation, and last update times
- Ensure all sensitive data is properly encrypted and access-controlled

**User Settings Entity Requirements:**
- Create a separate UserSettings model linked one-to-one with User
- Implement notification preferences: email notifications, push notifications, SMS notifications (each as boolean toggles)
- Design privacy controls: post visibility (public/friends/private), profile visibility, follower list visibility
- Include interaction controls: allow tagging, allow mentions (boolean flags)
- Implement security features: two-factor authentication toggle
- Support personalization: language preference (ISO 639-1), timezone, UI theme (light/dark/auto)
- Ensure all settings have sensible defaults and are easily modifiable

### 2. Content Management System
Develop a flexible content system supporting multiple media types:

**Post Entity Requirements:**
- Create a Post model with UUID primary key and foreign key relationship to User
- Support rich content: text content (max 5000 characters), content type classification (text/image/video/link)
- Implement visibility controls matching user privacy settings (public/friends/private)
- Include content metadata: edit status, pin status, location tagging, hashtag array, user mention array
- Support social features: reply threading (self-referencing), repost functionality with original post tracking
- Maintain engagement metrics: likes count, comments count, reposts count, views count (all with default 0, minimum 0)
- Track content lifecycle: creation timestamp, last update timestamp

**Media Entity Requirements:**
- Design a Media model for post attachments with foreign key to Post
- Support multiple media types: image, video, audio, document with proper MIME type validation
- Store media metadata: file URL, thumbnail URL, file size (bytes), dimensions for visual media, duration for time-based media
- Include accessibility features: alt text for images (max 200 characters)
- Implement ordering system for multiple media per post
- Track upload timestamps and ensure secure file handling

**Comment Entity Requirements:**
- Create a Comment model supporting hierarchical threading
- Link comments to posts via foreign key and support nested replies through self-referencing parent_comment_id
- Include content field (max 1000 characters), user mentions array, edit status
- Maintain engagement metrics: likes count, replies count
- Track temporal data: creation and update timestamps
- Ensure proper moderation capabilities

### 3. Social Interaction Framework
Implement comprehensive social networking features:

**Follow Relationship Requirements:**
- Design a Follow model managing user-to-user relationships
- Include follower_id and following_id foreign keys with unique constraint preventing duplicates
- Implement follow status states: pending, accepted, blocked to support private accounts
- Prevent self-following through database constraints
- Track relationship creation timestamps for analytics

**Like System Requirements:**
- Create a polymorphic Like model supporting both posts and comments
- Use likeable_type and likeable_id for flexible content liking
- Implement unique constraint preventing duplicate likes from same user
- Track like timestamps for engagement analytics
- Ensure proper cascade handling when content is deleted

**Block System Requirements:**
- Design a Block model for user safety and content filtering
- Include blocker_id and blocked_id with unique constraint
- Support optional blocking reason (max 200 characters)
- Implement bidirectional blocking effects in application logic
- Track block timestamps and prevent self-blocking

### 4. Messaging Infrastructure
Build a scalable real-time messaging system:

**Conversation Entity Requirements:**
- Create a Conversation model supporting both direct and group messaging
- Include conversation type (direct/group), optional title and description for groups
- Track conversation creator, active status, last message timestamp
- Support conversation metadata and participant management

**Conversation Participant Requirements:**
- Design ConversationParticipant model for many-to-many user-conversation relationships
- Implement participant roles: member, admin with appropriate permissions
- Track join/leave timestamps, mute status, last read timestamps
- Ensure unique active participation per user per conversation

**Message Entity Requirements:**
- Create Message model with foreign keys to Conversation and User (sender)
- Support multiple message types: text, image, video, file, system messages
- Include message content (max 2000 characters), reply threading capability
- Implement message status flags: edited, deleted (soft delete)
- Track message timestamps for chronological ordering

**Message Media Requirements:**
- Design MessageMedia model for file attachments in messages
- Support various media types with proper validation and storage
- Include original filename, file size, MIME type for proper handling
- Ensure secure file upload and access controls

### 5. Content Discovery System
Implement robust content discovery and trending mechanisms:

**Hashtag Entity Requirements:**
- Create Hashtag model with unique name constraint (lowercase, 1-50 characters)
- Include display name for proper capitalization, optional description
- Maintain hashtag metrics: posts count, followers count
- Implement trending status flag and popularity tracking
- Support hashtag lifecycle management

**Hashtag Follow Requirements:**
- Design HashtagFollow model for user hashtag subscriptions
- Implement unique constraint preventing duplicate follows
- Track follow timestamps for trend analysis
- Enable hashtag-based content filtering and recommendations

**Trending System Requirements:**
- Create Trending model for dynamic content promotion
- Support multiple content types: hashtag, user, post with polymorphic relationships
- Implement trending scores with geographic and categorical filtering
- Include expiration timestamps for trend lifecycle management
- Enable real-time trend updates and regional customization

### 6. Notification Infrastructure
Develop a comprehensive notification system:

**Notification Entity Requirements:**
- Design Notification model with foreign key to recipient User
- Support multiple notification types: like, comment, follow, mention, message
- Include structured notification data: title, message content, additional metadata JSON
- Track notification actor (triggering user), related entity type and ID
- Implement notification status: read/unread, sent status, priority levels
- Include timestamps for creation, read status, and delivery tracking

### 7. Administrative and Moderation Tools
Build comprehensive platform governance systems:

**Report Entity Requirements:**
- Create Report model for content and user reporting
- Support reporting various content types: user, post, comment, message
- Include structured reporting: reason categories (spam, harassment, inappropriate, copyright, other)
- Implement report workflow: status tracking (pending, reviewing, resolved, dismissed)
- Track reporter, reported content/user, reviewing admin, resolution details
- Include timestamps for report lifecycle management

**Admin Action Requirements:**
- Design AdminAction model for administrative activity logging
- Support various action types: ban, unban, delete, warn, verify
- Track action targets (users, content), performing admin, action reasons
- Include action duration for temporary measures, metadata for complex actions
- Ensure comprehensive audit trail for all administrative activities

### 8. Analytics and Performance Tracking
Implement data-driven insights and performance monitoring:

**User Activity Requirements:**
- Create UserActivity model for behavioral tracking
- Track various activity types: login, logout, post creation, engagement actions
- Include session metadata: IP address, user agent, platform identification
- Support privacy-compliant activity logging with proper data retention policies
- Enable user behavior analysis and platform optimization

**Post Analytics Requirements:**
- Design PostAnalytics model for content performance tracking
- Implement daily analytics aggregation: views, likes, comments, reposts, reach
- Calculate engagement rates and performance metrics
- Support time-series analysis with unique daily records per post
- Enable content creator insights and platform trend analysis

## Data Relationship Requirements

**Primary Relationships:**
- Establish one-to-many relationships: User→Posts, Post→Media, Post→Comments, Conversation→Messages
- Implement many-to-many relationships: User↔User (Follow), User↔Conversation (Participants), User↔Hashtag (Follows)
- Create polymorphic relationships: Likes→Posts/Comments, Reports→Various Content Types
- Support hierarchical relationships: Comment threading, Reply chains

**Data Integrity Requirements:**
- Implement proper foreign key constraints with cascade rules
- Create unique constraints preventing duplicate relationships
- Add check constraints for business rules (no self-following, minimum ages, etc.)
- Design soft delete mechanisms for content recovery
- Ensure referential integrity across all entity relationships

**Performance Optimization Requirements:**
- Create strategic database indexes on frequently queried fields
- Implement composite indexes for complex query patterns
- Design efficient pagination strategies for large datasets
- Optimize queries for social media usage patterns (timeline generation, user feeds)
- Plan for horizontal scaling and database sharding strategies

## Security and Privacy Requirements

**Data Protection:**
- Implement field-level encryption for sensitive user data
- Design role-based access control with proper permission systems
- Ensure GDPR compliance with data portability and deletion rights
- Implement audit logging for all data access and modifications
- Create secure API endpoints with proper authentication and authorization

**Privacy Controls:**
- Respect user privacy settings in all data access patterns
- Implement content visibility filters based on user relationships
- Design privacy-preserving analytics that don't expose individual user data
- Ensure blocked users cannot access each other's content or data
- Create mechanisms for users to control their data sharing and visibility

## Scalability and Performance Requirements

**Database Design:**
- Plan for millions of users and billions of content items
- Design efficient query patterns for real-time features (messaging, notifications)
- Implement proper indexing strategies for search and discovery features
- Plan for data archiving and cleanup policies
- Design for horizontal scaling across multiple database instances

**Caching Strategy:**
- Identify frequently accessed data for caching layers
- Plan cache invalidation strategies for real-time updates
- Design session management for scalable user authentication
- Implement efficient feed generation and caching mechanisms

This data model specification provides the foundation for building a comprehensive, scalable, and secure social media platform with modern features and robust administrative capabilities.
`