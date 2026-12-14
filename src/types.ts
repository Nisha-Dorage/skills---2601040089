export type SkillCategory =
  | 'Programming'
  | 'Design'
  | 'Languages'
  | 'Music'
  | 'Academics'
  | 'Productivity';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type SessionDuration = 30 | 60;

export type BookingStatus = 'Booked' | 'Completed' | 'Cancelled';

export type LedgerEventType = 'booking' | 'refund' | 'earning';

export interface Member {
  id: string;
  name: string;
  major: string;
  year: string;
  avatarColor: string;
  bio: string;
  startingCredits: number;
  balance: number;
}

export interface TimeSlot {
  id: string;
  offerId: string;
  startTime: string; // ISO string
  isBooked: boolean;
  bookingId: string | null;
}

export interface Offer {
  id: string;
  title: string;
  description: string;
  mentorId: string;
  mentorName: string;
  category: SkillCategory;
  level: SkillLevel;
  duration: SessionDuration;
  creditCost: number; // integer 1..5
  seedRatingSum: number;
  seedRatingCount: number;
  averageRating: number;
  ratingCount: number;
  slots: TimeSlot[];
  createdAt: string;
}

export interface Booking {
  id: string; // BK-XXXXXX
  offerId: string;
  slotId: string;
  skillTitle: string;
  category: SkillCategory;
  duration: SessionDuration;
  mentorId: string;
  mentorName: string;
  learnerId: string;
  learnerName: string;
  startTime: string; // ISO string
  endTime: string; // ISO string
  creditCost: number;
  status: BookingStatus;
  createdAt: string;
  completedAt: string | null;
  cancelledAt: string | null;
  refundAmount: number | null;
  rating: number | null; // 1..5
  ratedAt: string | null;
}

export interface LedgerEntry {
  id: string;
  memberId: string;
  type: LedgerEventType;
  delta: number; // negative for booking, positive/zero for refund, positive for earning
  balanceAfter: number;
  bookingId: string;
  skillTitle: string;
  description: string;
  timestamp: string; // ISO string
}

export interface SkillSwapState {
  activeMemberId: string;
  members: Member[];
  offers: Offer[];
  bookings: Booking[];
  ledger: LedgerEntry[];
  lastResetAt: string;
}

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  message?: string;
  data?: T;
  state: SkillSwapState;
}
