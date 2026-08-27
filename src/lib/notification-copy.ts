import type { NotificationType } from "@prisma/client";

export function notificationText(type: NotificationType, actorUsername: string): string {
  switch (type) {
    case "new_follower":
      return `${actorUsername} started following you`;
    case "post_like":
      return `${actorUsername} liked your post`;
    case "post_comment":
      return `${actorUsername} commented on your post`;
    case "post_repost":
      return `${actorUsername} reposted your build`;
    case "event_rsvp":
      return `${actorUsername} is going to your event`;
    case "new_message":
      return `${actorUsername} sent you a message`;
    default:
      return "New notification";
  }
}

interface NotificationLike {
  type: NotificationType;
  postId?: string | null;
  eventId?: string | null;
  conversationId?: string | null;
  actor?: { username: string } | null;
}

export function notificationHref(n: NotificationLike): string {
  switch (n.type) {
    case "new_follower":
      return n.actor ? `/u/${n.actor.username}` : "#";
    case "post_like":
    case "post_comment":
    case "post_repost":
      return n.postId ? `/post/${n.postId}` : "#";
    case "event_rsvp":
      return n.eventId ? `/events/${n.eventId}` : "#";
    case "new_message":
      return n.conversationId ? `/messages/${n.conversationId}` : "#";
    default:
      return "#";
  }
}
