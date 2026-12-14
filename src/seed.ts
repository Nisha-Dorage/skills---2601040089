import {
  Booking,
  LedgerEntry,
  Member,
  Offer,
  SkillCategory,
  SkillLevel,
  SkillSwapState,
} from './types';

export const STARTING_CREDITS = 10;

export const SKILL_CATEGORIES: SkillCategory[] = [
  'Programming',
  'Design',
  'Languages',
  'Music',
  'Academics',
  'Productivity',
];

export const SKILL_LEVELS: SkillLevel[] = [
  'Beginner',
  'Intermediate',
  'Advanced',
];

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

function atOffset(base: Date, offsetMs: number): string {
  // Round to nearest 5 minutes for tidy display while preserving exact relative offset intent
  const raw = base.getTime() + offsetMs;
  return new Date(raw).toISOString();
}

export function createSeedState(now: Date = new Date()): SkillSwapState {
  const members: Member[] = [
    {
      id: 'm-aarav',
      name: 'Aarav Mehta',
      major: 'B.Tech Computer Science',
      year: 'Year 3',
      avatarColor: '#0F766E',
      bio: 'Full-stack builder & algorithms tutor who loves clean TypeScript.',
      startingCredits: STARTING_CREDITS,
      balance: STARTING_CREDITS,
    },
    {
      id: 'm-priya',
      name: 'Priya Nair',
      major: 'B.Des Interaction Design',
      year: 'Year 2',
      avatarColor: '#B45309',
      bio: 'Design systems enthusiast teaching Figma auto-layout and UX critiques.',
      startingCredits: STARTING_CREDITS,
      balance: STARTING_CREDITS,
    },
    {
      id: 'm-rohan',
      name: 'Rohan Kulkarni',
      major: 'B.A. Economics',
      year: 'Year 4',
      avatarColor: '#1D4ED8',
      bio: 'Data storytelling, Notion workflows, and conversational Spanish.',
      startingCredits: STARTING_CREDITS,
      balance: STARTING_CREDITS,
    },
    {
      id: 'm-ananya',
      name: 'Ananya Iyer',
      major: 'B.Sc Physics & Math',
      year: 'Year 3',
      avatarColor: '#7C3AED',
      bio: 'Classical violinist and calculus peer mentor.',
      startingCredits: STARTING_CREDITS,
      balance: STARTING_CREDITS,
    },
    {
      id: 'm-kabir',
      name: 'Kabir Sharma',
      major: 'B.Tech Electronics',
      year: 'Year 2',
      avatarColor: '#BE123C',
      bio: 'Embedded systems, acoustic guitar fingerstyle, and Python automation.',
      startingCredits: STARTING_CREDITS,
      balance: STARTING_CREDITS,
    },
    {
      id: 'm-meera',
      name: 'Meera Joshi',
      major: 'M.Sc Data Science',
      year: 'Year 1',
      avatarColor: '#0369A1',
      bio: 'SQL query optimization, LaTeX typesetting, and Japanese basics.',
      startingCredits: STARTING_CREDITS,
      balance: STARTING_CREDITS,
    },
  ];

  const memberById = (id: string) => members.find((m) => m.id === id)!;

  interface SeedOfferSpec {
    id: string;
    title: string;
    description: string;
    mentorId: string;
    category: SkillCategory;
    level: SkillLevel;
    duration: 30 | 60;
    creditCost: number;
    ratingSum: number;
    ratingCount: number;
    slotOffsetsMs: number[];
  }

  const offerSpecs: SeedOfferSpec[] = [
    {
      id: 'off-01',
      title: 'TypeScript & React State Patterns',
      description: 'Learn discriminated unions, custom hooks, and predictable reducer architecture.',
      mentorId: 'm-aarav',
      category: 'Programming',
      level: 'Intermediate',
      duration: 60,
      creditCost: 3,
      ratingSum: 24,
      ratingCount: 5,
      slotOffsetsMs: [-45 * MINUTE_MS, 4 * HOUR_MS, 1 * DAY_MS + 2 * HOUR_MS, 3 * DAY_MS],
    },
    {
      id: 'off-02',
      title: 'Data Structures & Graph Traversal Prep',
      description: 'Step-by-step BFS, DFS, and shortest-path walkthroughs for coding interviews.',
      mentorId: 'm-aarav',
      category: 'Programming',
      level: 'Advanced',
      duration: 60,
      creditCost: 4,
      ratingSum: 19,
      ratingCount: 4,
      slotOffsetsMs: [-1 * DAY_MS, 6 * HOUR_MS, 2 * DAY_MS + 3 * HOUR_MS, 5 * DAY_MS],
    },
    {
      id: 'off-03',
      title: 'Figma Auto-Layout & Component Tokens',
      description: 'Build responsive card grids and reusable design tokens from scratch.',
      mentorId: 'm-priya',
      category: 'Design',
      level: 'Beginner',
      duration: 60,
      creditCost: 3,
      ratingSum: 28,
      ratingCount: 6,
      slotOffsetsMs: [65 * MINUTE_MS, 1 * DAY_MS, 2 * DAY_MS + 4 * HOUR_MS, 4 * DAY_MS],
    },
    {
      id: 'off-04',
      title: 'Portfolio Case Study Visual Critique',
      description: 'Live 30-minute review of your UI layout, typography hierarchy, and spacing.',
      mentorId: 'm-priya',
      category: 'Design',
      level: 'Intermediate',
      duration: 30,
      creditCost: 2,
      ratingSum: 14,
      ratingCount: 3,
      slotOffsetsMs: [3 * HOUR_MS, 1 * DAY_MS + 5 * HOUR_MS, 3 * DAY_MS + 2 * HOUR_MS],
    },
    {
      id: 'off-05',
      title: 'Conversational Spanish for Campus Travel',
      description: 'Practical everyday dialogues, pronunciation drills, and confidence building.',
      mentorId: 'm-rohan',
      category: 'Languages',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      ratingSum: 22,
      ratingCount: 5,
      slotOffsetsMs: [-1 * DAY_MS - 3 * HOUR_MS, 26 * HOUR_MS, 2 * DAY_MS + 6 * HOUR_MS, 5 * DAY_MS + 1 * HOUR_MS],
    },
    {
      id: 'off-06',
      title: 'Notion Second Brain & Semester Planner',
      description: 'Set up linked course trackers, reading databases, and weekly review templates.',
      mentorId: 'm-rohan',
      category: 'Productivity',
      level: 'Beginner',
      duration: 30,
      creditCost: 1,
      ratingSum: 18,
      ratingCount: 4,
      slotOffsetsMs: [90 * MINUTE_MS, 18 * HOUR_MS, 4 * DAY_MS + 2 * HOUR_MS],
    },
    {
      id: 'off-07',
      title: 'Multivariable Calculus Problem Clinic',
      description: 'Bring tricky partial derivatives, gradients, and surface integral problems.',
      mentorId: 'm-ananya',
      category: 'Academics',
      level: 'Intermediate',
      duration: 60,
      creditCost: 2,
      ratingSum: 29,
      ratingCount: 6,
      slotOffsetsMs: [-20 * HOUR_MS, 5 * HOUR_MS, 2 * DAY_MS + 1 * HOUR_MS, 6 * DAY_MS],
    },
    {
      id: 'off-08',
      title: 'Music Theory & Chord Progressions Basics',
      description: 'Understand circle of fifths, intervals, and building emotional progressions.',
      mentorId: 'm-ananya',
      category: 'Music',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      ratingSum: 15,
      ratingCount: 3,
      slotOffsetsMs: [7 * HOUR_MS, 3 * DAY_MS + 4 * HOUR_MS, 5 * DAY_MS + 3 * HOUR_MS],
    },
    {
      id: 'off-09',
      title: 'Acoustic Guitar Fingerstyle Foundations',
      description: 'Right-hand thumb independence, clean chord transitions, and 2 starter pieces.',
      mentorId: 'm-kabir',
      category: 'Music',
      level: 'Intermediate',
      duration: 60,
      creditCost: 3,
      ratingSum: 19,
      ratingCount: 4,
      slotOffsetsMs: [8 * HOUR_MS, 1 * DAY_MS + 7 * HOUR_MS, 4 * DAY_MS + 5 * HOUR_MS],
    },
    {
      id: 'off-10',
      title: 'Python Scripting for Lab Data Cleanup',
      description: 'Automate CSV parsing, plots, and summary tables without repetitive Excel work.',
      mentorId: 'm-kabir',
      category: 'Programming',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      ratingSum: 13,
      ratingCount: 3,
      slotOffsetsMs: [10 * HOUR_MS, 2 * DAY_MS + 5 * HOUR_MS, 6 * DAY_MS + 2 * HOUR_MS],
    },
    {
      id: 'off-11',
      title: 'SQL Joins, Window Functions & Query Tuning',
      description: 'Write readable analytical SQL with CTEs, OVER clauses, and index awareness.',
      mentorId: 'm-meera',
      category: 'Programming',
      level: 'Advanced',
      duration: 60,
      creditCost: 5,
      ratingSum: 25,
      ratingCount: 5,
      slotOffsetsMs: [12 * HOUR_MS, 3 * DAY_MS + 1 * HOUR_MS, 6 * DAY_MS + 4 * HOUR_MS],
    },
    {
      id: 'off-12',
      title: 'LaTeX Thesis & Research Paper Formatting',
      description: 'Master BibTeX citations, multi-column figures, and clean equation alignment.',
      mentorId: 'm-meera',
      category: 'Academics',
      level: 'Intermediate',
      duration: 30,
      creditCost: 2,
      ratingSum: 17,
      ratingCount: 4,
      slotOffsetsMs: [14 * HOUR_MS, 2 * DAY_MS + 2 * HOUR_MS, 4 * DAY_MS + 6 * HOUR_MS],
    },
    {
      id: 'off-13',
      title: 'Japanese Hiragana & Everyday Greetings',
      description: 'Mnemonic reading practice and natural introductions for absolute beginners.',
      mentorId: 'm-meera',
      category: 'Languages',
      level: 'Beginner',
      duration: 30,
      creditCost: 1,
      ratingSum: 14,
      ratingCount: 3,
      slotOffsetsMs: [16 * HOUR_MS, 3 * DAY_MS + 5 * HOUR_MS, 5 * DAY_MS + 4 * HOUR_MS],
    },
    {
      id: 'off-14',
      title: 'Deep Focus & Pomodoro Exam Sprint System',
      description: 'Design distraction-proof study blocks and spaced-repetition revision schedules.',
      mentorId: 'm-priya',
      category: 'Productivity',
      level: 'Advanced',
      duration: 60,
      creditCost: 4,
      ratingSum: 20,
      ratingCount: 4,
      // Single slot that is seeded as already booked -> 0 open slots (Fully Booked!)
      slotOffsetsMs: [20 * HOUR_MS],
    },
  ];

  const offers: Offer[] = offerSpecs.map((spec) => {
    const mentor = memberById(spec.mentorId);
    return {
      id: spec.id,
      title: spec.title,
      description: spec.description,
      mentorId: spec.mentorId,
      mentorName: mentor.name,
      category: spec.category,
      level: spec.level,
      duration: spec.duration,
      creditCost: spec.creditCost,
      seedRatingSum: spec.ratingSum,
      seedRatingCount: spec.ratingCount,
      averageRating: Number((spec.ratingSum / spec.ratingCount).toFixed(2)),
      ratingCount: spec.ratingCount,
      createdAt: atOffset(now, -7 * DAY_MS),
      slots: spec.slotOffsetsMs.map((offsetMs, index) => ({
        id: `${spec.id}-slot-${index + 1}`,
        offerId: spec.id,
        startTime: atOffset(now, offsetMs),
        isBooked: false,
        bookingId: null,
      })),
    };
  });

  const bookings: Booking[] = [];
  const ledger: LedgerEntry[] = [];
  let ledgerSeq = 1;

  const applyLedger = (
    memberId: string,
    type: LedgerEntry['type'],
    delta: number,
    bookingId: string,
    skillTitle: string,
    description: string,
    timestamp: string
  ) => {
    const member = memberById(memberId);
    member.balance += delta;
    ledger.push({
      id: `led-${String(ledgerSeq++).padStart(4, '0')}`,
      memberId,
      type,
      delta,
      balanceAfter: member.balance,
      bookingId,
      skillTitle,
      description,
      timestamp,
    });
  };

  const seedBooking = (params: {
    id: string;
    offerId: string;
    slotIndex: number;
    learnerId: string;
    createdOffsetMs: number;
    status: Booking['status'];
    completedOffsetMs?: number;
    cancelledOffsetMs?: number;
    refundAmount?: number;
  }) => {
    const offer = offers.find((o) => o.id === params.offerId)!;
    const slot = offer.slots[params.slotIndex];
    const learner = memberById(params.learnerId);
    const mentor = memberById(offer.mentorId);
    const startMs = new Date(slot.startTime).getTime();
    const endTime = new Date(startMs + offer.duration * MINUTE_MS).toISOString();
    const createdAt = atOffset(now, params.createdOffsetMs);

    // Booking deducts credits immediately
    applyLedger(
      learner.id,
      'booking',
      -offer.creditCost,
      params.id,
      offer.title,
      `Booked "${offer.title}" with ${mentor.name}`,
      createdAt
    );

    let completedAt: string | null = null;
    let cancelledAt: string | null = null;
    let refundAmount: number | null = null;

    if (params.status === 'Booked') {
      slot.isBooked = true;
      slot.bookingId = params.id;
    } else if (params.status === 'Completed') {
      slot.isBooked = true;
      slot.bookingId = params.id;
      completedAt = atOffset(now, params.completedOffsetMs ?? -18 * HOUR_MS);
      applyLedger(
        mentor.id,
        'earning',
        offer.creditCost,
        params.id,
        offer.title,
        `Completed mentoring session for ${learner.name}`,
        completedAt
      );
    } else if (params.status === 'Cancelled') {
      // Slot remains free
      cancelledAt = atOffset(now, params.cancelledOffsetMs ?? -2 * DAY_MS);
      refundAmount = params.refundAmount ?? offer.creditCost;
      applyLedger(
        learner.id,
        'refund',
        refundAmount,
        params.id,
        offer.title,
        `Cancelled "${offer.title}" (100% refund, ≥2h before start)`,
        cancelledAt
      );
    }

    bookings.push({
      id: params.id,
      offerId: offer.id,
      slotId: slot.id,
      skillTitle: offer.title,
      category: offer.category,
      duration: offer.duration,
      mentorId: mentor.id,
      mentorName: mentor.name,
      learnerId: learner.id,
      learnerName: learner.name,
      startTime: slot.startTime,
      endTime,
      creditCost: offer.creditCost,
      status: params.status,
      createdAt,
      completedAt,
      cancelledAt,
      refundAmount,
      rating: null,
      ratedAt: null,
    });
  };

  // 1. Aarav completed a session yesterday (unrated so user can immediately test 1-5 rating in My Sessions!)
  seedBooking({
    id: 'BK-104201',
    offerId: 'off-07',
    slotIndex: 0, // -20h
    learnerId: 'm-aarav',
    createdOffsetMs: -3 * DAY_MS,
    status: 'Completed',
    completedOffsetMs: -19 * HOUR_MS,
  });

  // 2. Aarav had a cancelled session (shows Cancelled status & ledger refund entry)
  seedBooking({
    id: 'BK-104202',
    offerId: 'off-05',
    slotIndex: 0, // -1d 3h (now freed)
    learnerId: 'm-aarav',
    createdOffsetMs: -4 * DAY_MS,
    status: 'Cancelled',
    cancelledOffsetMs: -2 * DAY_MS,
    refundAmount: 2,
  });

  // 3. Aarav has 1 Booked session < 2 hours away (+65m) -> test 50% rounded-down refund
  seedBooking({
    id: 'BK-104203',
    offerId: 'off-03',
    slotIndex: 0, // +65m
    learnerId: 'm-aarav',
    createdOffsetMs: -5 * HOUR_MS,
    status: 'Booked',
  });

  // 4. Aarav has 1 Booked session >= 2 hours away (+26h) -> test 100% full refund
  // (Aarav has 2 active Booked sessions, so 1 more booking succeeds, and a 4th hits the 3-booking cap!)
  seedBooking({
    id: 'BK-104204',
    offerId: 'off-05',
    slotIndex: 1, // +26h
    learnerId: 'm-aarav',
    createdOffsetMs: -2 * HOUR_MS,
    status: 'Booked',
  });

  // 5. Aarav mentored Kabir yesterday -> Completed earning (+4 credits)
  seedBooking({
    id: 'BK-104205',
    offerId: 'off-02',
    slotIndex: 0, // -1d
    learnerId: 'm-kabir',
    createdOffsetMs: -3 * DAY_MS,
    status: 'Completed',
    completedOffsetMs: -22 * HOUR_MS,
  });

  // 6. Priya booked Aarav's slot that started 45 mins ago -> Aarav can immediately mark Completed in Mentor Desk!
  seedBooking({
    id: 'BK-104206',
    offerId: 'off-01',
    slotIndex: 0, // -45m
    learnerId: 'm-priya',
    createdOffsetMs: -1 * DAY_MS,
    status: 'Booked',
  });

  // 7. Rohan booked Aarav's future slot (+6h) -> tests Mentor Desk rejecting completion before start time
  seedBooking({
    id: 'BK-104207',
    offerId: 'off-02',
    slotIndex: 1, // +6h
    learnerId: 'm-rohan',
    createdOffsetMs: -3 * HOUR_MS,
    status: 'Booked',
  });

  // 8. Kabir booked the only slot on off-14 -> off-14 has 0 open slots ("Fully Booked" in Marketplace)
  seedBooking({
    id: 'BK-104208',
    offerId: 'off-14',
    slotIndex: 0, // +20h
    learnerId: 'm-kabir',
    createdOffsetMs: -4 * HOUR_MS,
    status: 'Booked',
  });

  return {
    activeMemberId: 'm-aarav',
    members,
    offers,
    bookings,
    ledger,
    lastResetAt: now.toISOString(),
  };
}
