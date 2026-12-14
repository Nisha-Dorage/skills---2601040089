import { describe, expect, it } from 'vitest';
import {
  bookSession,
  cancelBooking,
  completeBooking,
  createOffer,
  getOpenSlots,
  rateBooking,
  verifyLedgerInvariant,
} from './engine';
import { createSeedState } from './seed';

describe('SkillSwap Centralized Business Logic', () => {
  const baseNow = new Date('2026-12-14T10:00:00.000Z');

  it('seeds at least 12 offers, a fully booked offer, and satisfies ledger invariant', () => {
    const state = createSeedState(baseNow);
    expect(state.offers.length).toBeGreaterThanOrEqual(12);
    expect(state.members.every((m) => m.startingCredits === 10)).toBe(true);

    const fullyBooked = state.offers.filter(
      (o) => getOpenSlots(o, baseNow).length === 0
    );
    expect(fullyBooked.length).toBeGreaterThanOrEqual(1);

    const check = verifyLedgerInvariant(state);
    expect(check.valid).toBe(true);
    expect(check.issues).toEqual([]);
  });

  it('creates a valid booking, deducts credits, marks slot taken, and generates BK-XXXXXX ID', () => {
    const state = createSeedState(baseNow);
    const learnerId = 'm-ananya';
    const beforeBalance = state.members.find((m) => m.id === learnerId)!.balance;
    const offer = state.offers.find((o) => o.id === 'off-04')!; // Priya, cost 2
    const openSlot = getOpenSlots(offer, baseNow)[0];

    const res = bookSession(state, learnerId, offer.id, openSlot.id, baseNow);
    expect(res.ok).toBe(true);
    expect(res.data?.id).toMatch(/^BK-[A-Z0-9]{6}$/);

    const updatedLearner = res.state.members.find((m) => m.id === learnerId)!;
    expect(updatedLearner.balance).toBe(beforeBalance - offer.creditCost);

    const updatedSlot = res.state.offers
      .find((o) => o.id === offer.id)!
      .slots.find((s) => s.id === openSlot.id)!;
    expect(updatedSlot.isBooked).toBe(true);
    expect(updatedSlot.bookingId).toBe(res.data?.id);

    expect(verifyLedgerInvariant(res.state).valid).toBe(true);
  });

  it('enforces all 5 booking blocks with clear error messages', () => {
    const state = createSeedState(baseNow);

    // Block 5: Own offer
    const ownOffer = state.offers.find((o) => o.mentorId === 'm-aarav')!;
    const ownSlot = getOpenSlots(ownOffer, baseNow)[0];
    const blockOwn = bookSession(state, 'm-aarav', ownOffer.id, ownSlot.id, baseNow);
    expect(blockOwn.ok).toBe(false);
    expect(blockOwn.error).toMatch(/own skill offer/i);

    // Block 2a: Slot already taken
    const takenOffer = state.offers.find((o) => o.id === 'off-14')!;
    const takenSlot = takenOffer.slots[0];
    const blockTaken = bookSession(state, 'm-ananya', takenOffer.id, takenSlot.id, baseNow);
    expect(blockTaken.ok).toBe(false);
    expect(blockTaken.error).toMatch(/already been taken/i);

    // Block 2b: Slot in the past
    const pastOffer = state.offers.find((o) => o.id === 'off-05')!;
    const pastSlot = pastOffer.slots[0]; // -1d 3h (cancelled so isBooked=false, but in past)
    const blockPast = bookSession(state, 'm-ananya', pastOffer.id, pastSlot.id, baseNow);
    expect(blockPast.ok).toBe(false);
    expect(blockPast.error).toMatch(/in the past/i);

    // Block 4: Overlapping session
    // Aarav has BK-104203 on off-03 (+65m, 60m duration). Create an offer by Meera overlapping +80m.
    const overlapOfferRes = createOffer(
      state,
      'm-meera',
      {
        title: 'Overlap Test',
        description: 'Testing overlap block',
        category: 'Academics',
        level: 'Beginner',
        duration: 30,
        creditCost: 1,
        slotStartTimes: [new Date(baseNow.getTime() + 80 * 60_000).toISOString()],
      },
      baseNow
    );
    expect(overlapOfferRes.ok).toBe(true);
    const overlapRes = bookSession(
      overlapOfferRes.state,
      'm-aarav',
      overlapOfferRes.data!.id,
      overlapOfferRes.data!.slots[0].id,
      baseNow
    );
    expect(overlapRes.ok).toBe(false);
    expect(overlapRes.error).toMatch(/overlap/i);

    // Block 3: 3 active Booked bookings cap
    // Aarav already has 2 active Booked bookings (BK-104203, BK-104204). Book a 3rd valid one:
    const nonOverlapOffer = state.offers.find((o) => o.id === 'off-08')!; // cost 2, +7h
    const thirdRes = bookSession(
      state,
      'm-aarav',
      nonOverlapOffer.id,
      getOpenSlots(nonOverlapOffer, baseNow)[0].id,
      baseNow
    );
    expect(thirdRes.ok).toBe(true);

    // Attempt 4th active booking -> blocked!
    const fourthOffer = state.offers.find((o) => o.id === 'off-10')!; // cost 2, +10h
    const fourthRes = bookSession(
      thirdRes.state,
      'm-aarav',
      fourthOffer.id,
      getOpenSlots(fourthOffer, baseNow)[0].id,
      baseNow
    );
    expect(fourthRes.ok).toBe(false);
    expect(fourthRes.error).toMatch(/3 active/i);

    // Block 1: Insufficient credits
    // Give Kabir only 1 credit by booking a 5-credit offer first (Kabir starts seed with 10 - 4 - 4 = 2 credits)
    // Kabir currently has 2 credits; trying to book off-11 (5 credits) must fail with insufficient credits!
    const expensiveOffer = state.offers.find((o) => o.id === 'off-11')!;
    const insuffRes = bookSession(
      state,
      'm-kabir',
      expensiveOffer.id,
      getOpenSlots(expensiveOffer, baseNow)[0].id,
      baseNow
    );
    expect(insuffRes.ok).toBe(false);
    expect(insuffRes.error).toMatch(/Insufficient credits/i);
  });

  it('applies 100% refund >=2h before start and 50% rounded-down refund <2h before start, and rejects cancelling Completed/Cancelled', () => {
    const state = createSeedState(baseNow);

    // BK-104204 is +26h away, cost 2 -> 100% refund (+2)
    const fullRes = cancelBooking(state, 'm-aarav', 'BK-104204', baseNow);
    expect(fullRes.ok).toBe(true);
    expect(fullRes.data?.isFullRefund).toBe(true);
    expect(fullRes.data?.refundAmount).toBe(2);

    // BK-104203 is +65m away (<2h), cost 3 -> 50% rounded down = Math.floor(3 * 0.5) = 1
    const halfRes = cancelBooking(fullRes.state, 'm-aarav', 'BK-104203', baseNow);
    expect(halfRes.ok).toBe(true);
    expect(halfRes.data?.isFullRefund).toBe(false);
    expect(halfRes.data?.refundAmount).toBe(1);

    // Freed slot can be booked by another learner
    const freedOffer = halfRes.state.offers.find((o) => o.id === 'off-03')!;
    expect(freedOffer.slots[0].isBooked).toBe(false);

    // Reject cancelling already Cancelled
    const cancelAgain = cancelBooking(halfRes.state, 'm-aarav', 'BK-104203', baseNow);
    expect(cancelAgain.ok).toBe(false);
    expect(cancelAgain.error).toMatch(/already Cancelled/i);

    // Reject cancelling Completed (BK-104201)
    const cancelCompleted = cancelBooking(halfRes.state, 'm-aarav', 'BK-104201', baseNow);
    expect(cancelCompleted.ok).toBe(false);
    expect(cancelCompleted.error).toMatch(/Completed/i);

    expect(verifyLedgerInvariant(halfRes.state).valid).toBe(true);
  });

  it('allows rating a Completed session once and updates offer average rating immediately', () => {
    const state = createSeedState(baseNow);
    // BK-104201 is Completed for Aarav on off-07 (seed: sum 29, count 6 -> avg 4.83)
    const rateRes = rateBooking(state, 'm-aarav', 'BK-104201', 5, baseNow);
    expect(rateRes.ok).toBe(true);
    expect(rateRes.data?.ratingCount).toBe(7);
    expect(rateRes.data?.averageRating).toBe(Number((34 / 7).toFixed(2)));

    // Reject rating twice
    const rateTwice = rateBooking(rateRes.state, 'm-aarav', 'BK-104201', 4, baseNow);
    expect(rateTwice.ok).toBe(false);
    expect(rateTwice.error).toMatch(/already been rated/i);

    // Reject rating a Booked session
    const rateBooked = rateBooking(state, 'm-aarav', 'BK-104203', 5, baseNow);
    expect(rateBooked.ok).toBe(false);
  });

  it('validates offer creation and mentor completion timing & earnings', () => {
    const state = createSeedState(baseNow);

    // Invalid: no slots
    const noSlots = createOffer(
      state,
      'm-rohan',
      {
        title: 'Excel Pivot Tables',
        description: 'Fast analysis tricks',
        category: 'Productivity',
        level: 'Beginner',
        duration: 30,
        creditCost: 2,
        slotStartTimes: [],
      },
      baseNow
    );
    expect(noSlots.ok).toBe(false);

    // Invalid: credit cost out of range
    const badCost = createOffer(
      state,
      'm-rohan',
      {
        title: 'Excel Pivot Tables',
        description: 'Fast analysis tricks',
        category: 'Productivity',
        level: 'Beginner',
        duration: 30,
        creditCost: 6,
        slotStartTimes: [new Date(baseNow.getTime() + 3 * 3600_000).toISOString()],
      },
      baseNow
    );
    expect(badCost.ok).toBe(false);

    // Valid offer creation
    const validCreate = createOffer(
      state,
      'm-rohan',
      {
        title: 'Excel Pivot Tables',
        description: 'Fast analysis tricks',
        category: 'Productivity',
        level: 'Beginner',
        duration: 30,
        creditCost: 2,
        slotStartTimes: [new Date(baseNow.getTime() + 3 * 3600_000).toISOString()],
      },
      baseNow
    );
    expect(validCreate.ok).toBe(true);

    // Mentor completion before start time -> rejected (BK-104207 is +6h)
    const earlyComplete = completeBooking(state, 'm-aarav', 'BK-104207', baseNow);
    expect(earlyComplete.ok).toBe(false);
    expect(earlyComplete.error).toMatch(/before its scheduled start time/i);

    // Mentor completion after start time -> succeeds and awards credits (BK-104206 is -45m, cost 3)
    const aaravBefore = state.members.find((m) => m.id === 'm-aarav')!.balance;
    const validComplete = completeBooking(state, 'm-aarav', 'BK-104206', baseNow);
    expect(validComplete.ok).toBe(true);
    const aaravAfter = validComplete.state.members.find((m) => m.id === 'm-aarav')!.balance;
    expect(aaravAfter).toBe(aaravBefore + 3);
    expect(verifyLedgerInvariant(validComplete.state).valid).toBe(true);
  });
});
