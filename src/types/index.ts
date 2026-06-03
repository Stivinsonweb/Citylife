export type UserType =
  | 'ciudadano'
  | 'comerciante'
  | 'superadmin'
  | 'admin'
  | 'policia'
  | 'bombero'
  | 'invitado';

/** Roles disponibles en registro público */
export type PublicUserType = 'ciudadano' | 'comerciante';

/** Roles que el superadmin puede crear */
export type ManagedUserType = Exclude<UserType, 'superadmin'>;

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  city: string;
  memberSince: string;
  userType: UserType;
  username?: string;
  badge?: string;
  department?: string;
  active?: boolean;
}

export interface CreateEntityPayload {
  name: string;
  email: string;
  username?: string;
  phone: string;
  city: string;
  password: string;
  userType: ManagedUserType;
  badge?: string;
  department?: string;
  avatar?: string;
}

export interface MerchantStore {
  userId: string;
  storeName: string;
  description: string;
  address: string;
  latitude: number;
  longitude: number;
  products: MerchantProduct[];
}

export interface MerchantProduct {
  id: string;
  name: string;
  price: string;
}

export type ChatType = 'ciudadano-ciudadano' | 'ciudadano-comerciante';

export type MessageRequestStatus = 'none' | 'pending' | 'accepted' | 'declined';

export type FriendshipStatus = 'none' | 'pending_out' | 'pending_in' | 'friends';

export interface ChatParticipant {
  id: string;
  name: string;
  userType: UserType;
  avatar?: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  timestamp: string;
  isMessageRequest?: boolean;
}

export interface ChatConversation {
  id: string;
  type: ChatType;
  participants: ChatParticipant[];
  peerUserId: string;
  ownerUserId?: string;
  lastMessage: string;
  lastTimestamp: string;
  unread: number;
  messageRequestStatus?: MessageRequestStatus;
  messageRequestInitiatorId?: string;
}

export interface FriendshipRecord {
  id: string;
  userId: string;
  friendId: string;
  status: 'pending' | 'accepted';
  requestedBy: string;
  createdAt: string;
}

export interface BlockedUserRecord {
  blockerId: string;
  blockedId: string;
  blockedAt: string;
}

export interface UserReportRecord {
  id: string;
  reporterId: string;
  reportedId: string;
  reason?: string;
  createdAt: string;
}

export interface UserPresence {
  userId: string;
  isOnline: boolean;
  lastSeenAt: string;
}

export interface SendMessageResult {
  message?: ChatMessage;
  error?: string;
  blocked?: boolean;
}

export interface UrbanAlert {
  id: string;
  type: 'info' | 'warning' | 'emergency';
  title: string;
  message: string;
  location: string;
  timestamp: string;
}

export interface QuickAccess {
  id: string;
  label: string;
  icon: string;
  route: string;
  color: string;
}

export interface TourismSpot {
  id: string;
  name: string;
  location: string;
  image: string;
  rating: number;
  category: string;
  distance: string;
  latitude?: number;
  longitude?: number;
  authorId?: string;
  authorName?: string;
  description?: string;
}

export interface Business {
  id: string;
  name: string;
  category: string;
  image: string;
  rating: number;
  distance: string;
  isOpen: boolean;
}

export interface Event {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  image: string;
  category: string;
  attendees: number;
  latitude?: number;
  longitude?: number;
  authorId?: string;
  description?: string;
}

export interface CreateEventPayload {
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
}

export interface CreateTourismPayload {
  name: string;
  category: string;
  description: string;
  location: string;
  image?: string;
}

export interface Activity {
  id: string;
  type: 'payment' | 'booking' | 'alert' | 'event';
  title: string;
  subtitle: string;
  timestamp: string;
  amount?: number;
}

export interface WalletCard {
  id: string;
  type: 'balance' | 'transit' | 'rewards';
  label: string;
  value: string;
  gradient: [string, string];
}

export interface Transaction {
  id: string;
  title: string;
  category: string;
  amount: number;
  date: string;
  type: 'credit' | 'debit';
}

export interface MapMarker {
  id: string;
  title: string;
  description: string;
  latitude: number;
  longitude: number;
  category: 'security' | 'mobility' | 'tourism' | 'commerce' | 'event';
  address?: string;
  source?: 'osm' | 'fallback';
}

export interface PostComment {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  text: string;
  timestamp: string;
  parentId?: string;
}

export type PostType = 'text' | 'image' | 'poll';

export interface PollOption {
  id: string;
  text: string;
  votes: string[];
}

export interface RepostReference {
  postId: string;
  authorId: string;
  authorName: string;
  authorCity: string;
  type: PostType;
  content: string;
  image?: string;
}

export interface CitizenPost {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  authorCity: string;
  type: PostType;
  content: string;
  image?: string;
  repostOf?: RepostReference;
  poll?: {
    question: string;
    options: PollOption[];
  };
  timestamp: string;
  /** ISO para mostrar hora colombiana en el feed. */
  createdAt?: string;
  likes: string[];
  reactions?: Record<string, string>;
  comments: PostComment[];
  reports: number;
  reportedBy?: string[];
}

export type IncidentReportStatus = 'enviado' | 'recibido' | 'en_camino' | 'resuelto';

export type IncidentRecipientRole = 'policia' | 'bombero' | 'admin' | 'superadmin';

export interface IncidentReport {
  id: string;
  authorId: string;
  authorName: string;
  authorCity: string;
  recipientRole: IncidentRecipientRole;
  recipientLabel: string;
  recipientUserIds: string[];
  description: string;
  status: IncidentReportStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePostPayload {
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  authorCity: string;
  type: PostType;
  content: string;
  image?: string;
  pollQuestion?: string;
  pollOptions?: string[];
}

export interface ExploreCategory {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  image: string;
  route: string;
}

export interface OnboardingSlide {
  id: string;
  title: string;
  subtitle: string;
  image: string | number;
  imageFit?: 'cover' | 'contain';
}
