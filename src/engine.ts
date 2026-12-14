import {
  ActionResult,
  Booking,
  LedgerEntry,
  Member,
  Offer,
  SkillCategory,
  SkillLevel,
  SkillSwapState,
  TimeSlot,
} from './types';
import {
  createSeedState,
  SKILL_CATEGORIES,
  SKILL_LEVELS,
} from './seed';

export const STORAGE_KEY = 'skillswap_state_v1';
export const MAX_ACTIVE_BOOKINGS = 3;
export const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

export function cloneState(state: SkillSwapState): SkillSwapState {
  return JSON.parse(JSON.stringify(state)) as SkillSwapState;
}

export function loadState(now: Date = new Date()): SkillSwapState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createSeedState(now);
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedState(now);
      saveState(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as SkillSwapState;
    if (
      !parsed ||
      !Array.isArray(parsed.members) ||
      !Array.isArray(parsed.offers) ||
      !Array.isArray(parsed.bookings) ||
      !Array.isArray(parsed.ledger) ||
      parsed.members.length === 0
    ) {
      const seed = createSeedState(now);
      saveState(seed);
      return seed;
    }
    return parsed;
  } catch {
    const seed = createSeedState(now);
    saveState(seed);
    return seed;
  }
}

export function saveState(state: SkillSwapState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetDemoData(now: Date = new Date()): SkillSwapState {
  const seed = createSeedState(now);
  saveState(seed);
  return seed;
}

export function getMemberById(state: SkillSwapState, memberId: string): Member | undefined {
  return state.members.find((m) => m.id === memberId);
}

export function getActiveMember(state: SkillSwapState): Member {
  return getMemberById(state, state.activeMemberId) ?? state.members[0];
}

export function setActiveMember(state: SkillSwapState, memberId: string): SkillSwapState {
  if (!state.members.some((m) => m.id === memberId)) {
    return state;
  }
  const next: SkillSwapState = {
    ...state,
    activeMemberId: memberId,
  };
  saveState(next);
  return next;
}

/**
 * Returns upcoming unbooked slots over the next 7 days (strictly in the future).
 */
export function getOpenSlots(offer: Offer, now: Date = new Date()): TimeSlot[] {
  const nowMs = now.getTime();
  const maxMs = nowMs + SEVEN_DAYS_MS;
  return offer.slots
    .filter((slot) => {
      if (slot.isBooked) return false;
      const startMs = new Date(slot.startTime).getTime();
      return startMs > nowMs && startMs <= maxMs;
    })
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
}

export function getActiveBookedCount(state: SkillSwapState, learnerId: string): number {
  return state.bookings.filter(
    (b) => b.learnerId === learnerId && b.status === 'Booked'
  ).length;
}

export function generateBookingId(existingBookings: Booking[]): string {
  const existing = new Set(existingBookings.map((b) => b.id));
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 100; attempt++) {
    let suffix = '';
    for (let i = 0; i < 6; i++) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
    const candidate = `BK-${suffix}`;
    if (!existing.has(candidate)) {
      return candidate;
    }
  }
  return `BK-${Date.now().toString(36).slice(-6).toUpperCase()}`;
}

function appendLedgerEntry(
  nextState: SkillSwapState,
  params: {
    member: Member;
    type: LedgerEntry['type'];
    delta: number;
    bookingId: string;
    skillTitle: string;
    description: string;
    timestamp: string;
  }
): void {
  params.member.balance += params.delta;
  const entry: LedgerEntry = {
    id: `led-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    memberId: params.member.id,
    type: params.type,
    delta: params.delta,
    balanceAfter: params.member.balance,
    bookingId: params.bookingId,
    skillTitle: params.skillTitle,
    description: params.description,
    timestamp: params.timestamp,
  };
  nextState.ledger.push(entry);
}

/**
 * Guarantees invariant: member.balance === member.startingCredits + sum(ledgerEntries)
 */
export function verifyLedgerInvariant(state: SkillSwapState): {
  valid: boolean;
  issues: string[];
} {
  const issues: string[] = [];
  for (const member of state.members) {
    const sum = state.ledger
      .filter((e) => e.memberId === member.id)
      .reduce((acc, e) => acc + e.delta, 0);
    const expected = member.startingCredits + sum;
    if (member.balance !== expected) {
      issues.push(
        `${member.name} (${member.id}): balance=${member.balance}, expected=${expected}`
      );
    }
  }
  return { valid: issues.length === 0, issues };
}

/**
 * Centralized Session Booking with all 5 strict booking blocks.
 */
export function bookSession(
  state: SkillSwapState,
  learnerId: string,
  offerId: string,
  slotId: string,
  now: Date = new Date()
): ActionResult<Booking> {
  const next = cloneState(state);
  const learner = next.members.find((m) => m.id === learnerId);
  const offer = next.offers.find((o) => o.id === offerId);

  if (!learner || !offer) {
    return {
      ok: false,
      error: 'Selected member or skill offer could not be found.',
      state,
    };
  }

  const slot = offer.slots.find((s) => s.id === slotId);
  if (!slot) {
    return {
      ok: false,
      error: 'Selected time slot could not be found.',
      state,
    };
  }

  // Block 5: Learner trying to book their own offer
  if (offer.mentorId === learnerId) {
    return {
      ok: false,
      error: 'You cannot book your own skill offer. Switch to another member to book this session.',
      state,
    };
  }

  // Block 2: Slot is already taken or in the past (startTime <= now)
  const slotStartMs = new Date(slot.startTime).getTime();
  const nowMs = now.getTime();
  if (slot.isBooked) {
    return {
      ok: false,
      error: 'This time slot has already been taken by another learner.',
      state,
    };
  }
  if (slotStartMs <= nowMs) {
    return {
      ok: false,
      error: 'This time slot is in the past and cannot be booked.',
      state,
    };
  }

  // Block 3: Learner already has 3 active (Booked) bookings
  const learnerActiveBookings = next.bookings.filter(
    (b) => b.learnerId === learnerId && b.status === 'Booked'
  );
  if (learnerActiveBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      error: `Booking limit reached: you already have ${MAX_ACTIVE_BOOKINGS} active (Booked) sessions. Cancel or complete one before booking another.`,
      state,
    };
  }

  // Block 4: Learner already has another session that overlaps in time
  const slotEndMs = slotStartMs + offer.duration * MINUTE_MS;
  const overlapping = learnerActiveBookings.find((b) => {
    const existingStartMs = new Date(b.startTime).getTime();
    const existingEndMs = new Date(b.endTime).getTime();
    return existingStartMs < slotEndMs && slotStartMs < existingEndMs;
  });
  if (overlapping) {
    return {
      ok: false,
      error: `Schedule overlap: this slot overlaps with your existing session "${overlapping.skillTitle}" (${overlapping.id}).`,
      state,
    };
  }

  // Block 1: Learner does not have enough credits
  if (learner.balance < offer.creditCost) {
    return {
      ok: false,
      error: `Insufficient credits: "${offer.title}" costs ${offer.creditCost} credits, but your balance is ${learner.balance}.`,
      state,
    };
  }

  // Execute valid booking
  const bookingId = generateBookingId(next.bookings);
  const timestamp = now.toISOString();

  slot.isBooked = true;
  slot.bookingId = bookingId;

  const newBooking: Booking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    skillTitle: offer.title,
    category: offer.category,
    duration: offer.duration,
    mentorId: offer.mentorId,
    mentorName: offer.mentorName,
    learnerId: learner.id,
    learnerName: learner.name,
    startTime: slot.startTime,
    endTime: new Date(slotEndMs).toISOString(),
    creditCost: offer.creditCost,
    status: 'Booked',
    createdAt: timestamp,
    completedAt: null,
    cancelledAt: null,
    refundAmount: null,
    rating: null,
    ratedAt: null,
  };

  next.bookings.push(newBooking);

  appendLedgerEntry(next, {
    member: learner,
    type: 'booking',
    delta: -offer.creditCost,
    bookingId,
    skillTitle: offer.title,
    description: `Booked "${offer.title}" with ${offer.mentorName}`,
    timestamp,
  });

  saveState(next);
  return {
    ok: true,
    message: `Session booked! Confirmation ID: ${bookingId} (${offer.creditCost} credit${offer.creditCost === 1 ? '' : 's'} deducted).`,
    data: newBooking,
    state: next,
  };
}

/**
 * Centralized Session Cancellation with 2-hour refund window.
 */
export function cancelBooking(
  state: SkillSwapState,
  learnerId: string,
  bookingId: string,
  now: Date = new Date()
): ActionResult<{ booking: Booking; refundAmount: number; isFullRefund: boolean }> {
  const next = cloneState(state);
  const booking = next.bookings.find((b) => b.id === bookingId);

  if (!booking) {
    return { ok: false, error: 'Booking could not be found.', state };
  }
  if (booking.learnerId !== learnerId) {
    return {
      ok: false,
      error: 'Only the learner who booked this session can cancel it.',
      state,
    };
  }
  if (booking.status === 'Completed') {
    return {
      ok: false,
      error: `Cannot cancel booking ${booking.id}: it has already been marked Completed.`,
      state,
    };
  }
  if (booking.status === 'Cancelled') {
    return {
      ok: false,
      error: `Cannot cancel booking ${booking.id}: it is already Cancelled.`,
      state,
    };
  }

  const learner = next.members.find((m) => m.id === learnerId);
  if (!learner) {
    return { ok: false, error: 'Learner account not found.', state };
  }

  const msUntilStart = new Date(booking.startTime).getTime() - now.getTime();
  const isFullRefund = msUntilStart >= TWO_HOURS_MS;
  const refundAmount = isFullRefund
    ? booking.creditCost
    : Math.floor(booking.creditCost * 0.5);

  // Free the slot
  const offer = next.offers.find((o) => o.id === booking.offerId);
  const slot = offer?.slots.find((s) => s.id === booking.slotId);
  if (slot) {
    slot.isBooked = false;
    slot.bookingId = null;
  }

  const timestamp = now.toISOString();
  booking.status = 'Cancelled';
  booking.cancelledAt = timestamp;
  booking.refundAmount = refundAmount;

  appendLedgerEntry(next, {
    member: learner,
    type: 'refund',
    delta: refundAmount,
    bookingId: booking.id,
    skillTitle: booking.skillTitle,
    description: isFullRefund
      ? `Cancelled "${booking.skillTitle}" (100% full refund, ≥2h before start)`
      : `Cancelled "${booking.skillTitle}" (50% rounded-down refund, <2h before start)`,
    timestamp,
  });

  saveState(next);
  return {
    ok: true,
    message: isFullRefund
      ? `Booking ${booking.id} cancelled with 100% refund (+${refundAmount} credit${refundAmount === 1 ? '' : 's'}). Slot is open again.`
      : `Booking ${booking.id} cancelled within 2 hours of start. 50% rounded-down refund (+${refundAmount} credit${refundAmount === 1 ? '' : 's'}) credited.`,
    data: { booking, refundAmount, isFullRefund },
    state: next,
  };
}

/**
 * Centralized Session Completion (Mentor Desk).
 * Allowed only after start time has passed and while status is Booked.
 */
export function completeBooking(
  state: SkillSwapState,
  mentorId: string,
  bookingId: string,
  now: Date = new Date()
): ActionResult<Booking> {
  const next = cloneState(state);
  const booking = next.bookings.find((b) => b.id === bookingId);

  if (!booking) {
    return { ok: false, error: 'Booking could not be found.', state };
  }
  if (booking.mentorId !== mentorId) {
    return {
      ok: false,
      error: 'Only the mentor for this offer can mark the session completed.',
      state,
    };
  }
  if (booking.status === 'Cancelled') {
    return {
      ok: false,
      error: `Cannot mark ${booking.id} as Completed because it was Cancelled.`,
      state,
    };
  }
  if (booking.status === 'Completed') {
    return {
      ok: false,
      error: `Booking ${booking.id} is already marked Completed.`,
      state,
    };
  }

  const startMs = new Date(booking.startTime).getTime();
  if (now.getTime() < startMs) {
    return {
      ok: false,
      error: `Cannot mark ${booking.id} Completed before its scheduled start time.`,
      state,
    };
  }

  const mentor = next.members.find((m) => m.id === mentorId);
  if (!mentor) {
    return { ok: false, error: 'Mentor account not found.', state };
  }

  const timestamp = now.toISOString();
  booking.status = 'Completed';
  booking.completedAt = timestamp;

  appendLedgerEntry(next, {
    member: mentor,
    type: 'earning',
    delta: booking.creditCost,
    bookingId: booking.id,
    skillTitle: booking.skillTitle,
    description: `Completed mentoring "${booking.skillTitle}" for ${booking.learnerName}`,
    timestamp,
  });

  saveState(next);
  return {
    ok: true,
    message: `Session ${booking.id} marked Completed! +${booking.creditCost} credit${booking.creditCost === 1 ? '' : 's'} awarded to ${mentor.name}.`,
    data: booking,
    state: next,
  };
}

/**
 * Centralized Session Rating (1 to 5). Only once, and only when Completed.
 */
export function rateBooking(
  state: SkillSwapState,
  learnerId: string,
  bookingId: string,
  score: number,
  now: Date = new Date()
): ActionResult<Offer> {
  const next = cloneState(state);
  const booking = next.bookings.find((b) => b.id === bookingId);

  if (!booking) {
    return { ok: false, error: 'Booking could not be found.', state };
  }
  if (booking.learnerId !== learnerId) {
    return {
      ok: false,
      error: 'Only the learner of this session can rate it.',
      state,
    };
  }
  if (booking.status !== 'Completed') {
    return {
      ok: false,
      error: 'You can only rate a session once the mentor marks it Completed.',
      state,
    };
  }
  if (booking.rating !== null) {
    return {
      ok: false,
      error: `Session ${booking.id} has already been rated (${booking.rating}/5).`,
      state,
    };
  }
  if (!Number.isInteger(score) || score < 1 || score > 5) {
    return {
      ok: false,
      error: 'Rating must be an integer between 1 and 5.',
      state,
    };
  }

  const offer = next.offers.find((o) => o.id === booking.offerId);
  if (!offer) {
    return { ok: false, error: 'Associated skill offer not found.', state };
  }

  booking.rating = score;
  booking.ratedAt = now.toISOString();

  offer.seedRatingSum += score;
  offer.seedRatingCount += 1;
  offer.ratingCount = offer.seedRatingCount;
  offer.averageRating = Number(
    (offer.seedRatingSum / offer.seedRatingCount).toFixed(2)
  );

  saveState(next);
  return {
    ok: true,
    message: `Rated "${offer.title}" ${score}/5. Offer average is now ${offer.averageRating.toFixed(1)} (${offer.ratingCount} ratings).`,
    data: offer,
    state: next,
  };
}

export interface CreateOfferInput {
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  duration: 30 | 60;
  creditCost: number;
  slotStartTimes: string[]; // ISO or datetime-local parseable strings
}

/**
 * Centralized Offer Creation (Mentor Desk).
 */
export function createOffer(
  state: SkillSwapState,
  mentorId: string,
  input: CreateOfferInput,
  now: Date = new Date()
): ActionResult<Offer> {
  const next = cloneState(state);
  const mentor = next.members.find((m) => m.id === mentorId);
  if (!mentor) {
    return { ok: false, error: 'Mentor account not found.', state };
  }

  const title = input.title.trim();
  const description = input.description.trim();

  if (!title) {
    return { ok: false, error: 'Skill title is required.', state };
  }
  if (!description) {
    return { ok: false, error: 'Skill description is required.', state };
  }
  if (!SKILL_CATEGORIES.includes(input.category)) {
    return { ok: false, error: 'Please select a valid skill category.', state };
  }
  if (!SKILL_LEVELS.includes(input.level)) {
    return { ok: false, error: 'Please select a valid skill level.', state };
  }
  if (input.duration !== 30 && input.duration !== 60) {
    return { ok: false, error: 'Duration must be 30 or 60 minutes.', state };
  }
  if (
    !Number.isInteger(input.creditCost) ||
    input.creditCost < 1 ||
    input.creditCost > 5
  ) {
    return {
      ok: false,
      error: 'Credit cost must be a whole number between 1 and 5.',
      state,
    };
  }
  if (!input.slotStartTimes || input.slotStartTimes.length === 0) {
    return {
      ok: false,
      error: 'Please add at least one valid future time slot over the next 7 days.',
      state,
    };
  }

  const nowMs = now.getTime();
  const maxMs = nowMs + SEVEN_DAYS_MS;
  const parsedTimesMs: number[] = [];

  for (const raw of input.slotStartTimes) {
    const parsed = new Date(raw);
    const ms = parsed.getTime();
    if (Number.isNaN(ms)) {
      return {
        ok: false,
        error: `Invalid slot date/time: "${raw}".`,
        state,
      };
    }
    if (ms <= nowMs) {
      return {
        ok: false,
        error: 'All time slots must be strictly in the future.',
        state,
      };
    }
    if (ms > maxMs) {
      return {
        ok: false,
        error: 'All time slots must be within the next 7 days.',
        state,
      };
    }
    parsedTimesMs.push(ms);
  }

  parsedTimesMs.sort((a, b) => a - b);
  const durationMs = input.duration * MINUTE_MS;
  for (let i = 1; i < parsedTimesMs.length; i++) {
    if (parsedTimesMs[i] - parsedTimesMs[i - 1] < durationMs) {
      return {
        ok: false,
        error: 'Two time slots on the same offer cannot overlap.',
        state,
      };
    }
  }

  const offerId = `off-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
  const newOffer: Offer = {
    id: offerId,
    title,
    description,
    mentorId: mentor.id,
    mentorName: mentor.name,
    category: input.category,
    level: input.level,
    duration: input.duration,
    creditCost: input.creditCost,
    seedRatingSum: 0,
    seedRatingCount: 0,
    averageRating: 0,
    ratingCount: 0,
    createdAt: now.toISOString(),
    slots: parsedTimesMs.map((ms, idx) => ({
      id: `${offerId}-slot-${idx + 1}`,
      offerId,
      startTime: new Date(ms).toISOString(),
      isBooked: false,
      bookingId: null,
    })),
  };

  next.offers.unshift(newOffer);
  saveState(next);

  return {
    ok: true,
    message: `Published "${newOffer.title}" with ${newOffer.slots.length} upcoming slot${newOffer.slots.length === 1 ? '' : 's'}.`,
    data: newOffer,
    state: next,
  };
}
