import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  CheckCircle,
  Clock,
  Coins,
  GraduationCap,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Booking,
  Member,
  Offer,
  SkillCategory,
  SkillLevel,
} from '../types';
import { CreateOfferInput, getOpenSlots } from '../engine';
import { SKILL_CATEGORIES, SKILL_LEVELS } from '../seed';
import {
  formatDateTime,
  formatRelativeHint,
  formatTimeRange,
  toLocalDateTimeInputValue,
} from '../utils/format';

interface MentorDeskViewProps {
  offers: Offer[];
  bookings: Booking[];
  activeMember: Member;
  now: Date;
  onCreateOffer: (input: CreateOfferInput) => boolean;
  onCompleteBooking: (bookingId: string) => void;
}

export const MentorDeskView: React.FC<MentorDeskViewProps> = ({
  offers,
  bookings,
  activeMember,
  now,
  onCreateOffer,
  onCompleteBooking,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Programming');
  const [level, setLevel] = useState<SkillLevel>('Beginner');
  const [duration, setDuration] = useState<30 | 60>(30);
  const [creditCost, setCreditCost] = useState<string>('2');
  const [slotInput, setSlotInput] = useState<string>(() =>
    toLocalDateTimeInputValue(new Date(now.getTime() + 4 * 60 * 60 * 1000))
  );
  const [slotTimes, setSlotTimes] = useState<string[]>([]);

  const myOffers = useMemo(
    () => offers.filter((o) => o.mentorId === activeMember.id),
    [offers, activeMember.id]
  );

  const mentorBookings = useMemo(() => {
    return [...bookings]
      .filter((b) => b.mentorId === activeMember.id)
      .sort(
        (a, b) =>
          new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
      );
  }, [bookings, activeMember.id]);

  const addCustomSlot = () => {
    if (!slotInput) return;
    const parsed = new Date(slotInput);
    if (Number.isNaN(parsed.getTime())) return;
    const iso = parsed.toISOString();
    if (!slotTimes.includes(iso)) {
      setSlotTimes((prev) =>
        [...prev, iso].sort(
          (a, b) => new Date(a).getTime() - new Date(b).getTime()
        )
      );
    }
  };

  const addOffsetSlot = (hoursFromNow: number) => {
    const dt = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);
    dt.setSeconds(0, 0);
    const iso = dt.toISOString();
    if (!slotTimes.includes(iso)) {
      setSlotTimes((prev) =>
        [...prev, iso].sort(
          (a, b) => new Date(a).getTime() - new Date(b).getTime()
        )
      );
    }
  };

  const removeSlot = (iso: string) => {
    setSlotTimes((prev) => prev.filter((s) => s !== iso));
  };

  const handleSubmitOffer = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedCost = Number(creditCost);
    const ok = onCreateOffer({
      title,
      description,
      category,
      level,
      duration,
      creditCost: parsedCost,
      slotStartTimes: slotTimes,
    });
    if (ok) {
      setTitle('');
      setDescription('');
      setCreditCost('2');
      setSlotTimes([]);
    }
  };

  return (
    <section aria-labelledby="mentor-heading">
      <div className="section-header">
        <div>
          <h2 id="mentor-heading" className="section-title">
            Mentor Desk
          </h2>
          <p className="section-desc">
            Publish new skill offers for <strong>{activeMember.name}</strong> and mark completed sessions to earn credits.
          </p>
        </div>
        <div className="badges-row">
          <span className="badge badge-cat">
            My Offers: {myOffers.length}
          </span>
          <span className="badge badge-booked">
            Pending Sessions:{' '}
            {mentorBookings.filter((b) => b.status === 'Booked').length}
          </span>
        </div>
      </div>

      <div className="mentor-grid">
        {/* Create Offer Form */}
        <form className="card form-card" onSubmit={handleSubmitOffer} noValidate>
          <h3
            style={{
              margin: '0 0 0.9rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              fontSize: '1.1rem',
            }}
          >
            <CalendarPlus size={18} color="var(--accent)" />
            Create New Skill Offer
          </h3>

          <div className="form-grid">
            <div className="field-group full-span">
              <label htmlFor="offer-title" className="field-label">
                Skill Title
              </label>
              <input
                id="offer-title"
                type="text"
                className="input"
                placeholder="e.g. React Hooks & Custom State Workshop"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="field-group full-span">
              <label htmlFor="offer-desc" className="field-label">
                Session Description
              </label>
              <textarea
                id="offer-desc"
                rows={2}
                className="textarea"
                placeholder="What learners will practice or build during this session..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label htmlFor="offer-cat" className="field-label">
                Category
              </label>
              <select
                id="offer-cat"
                className="select"
                value={category}
                onChange={(e) => setCategory(e.target.value as SkillCategory)}
              >
                {SKILL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="offer-level" className="field-label">
                Level
              </label>
              <select
                id="offer-level"
                className="select"
                value={level}
                onChange={(e) => setLevel(e.target.value as SkillLevel)}
              >
                {SKILL_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="offer-duration" className="field-label">
                Duration
              </label>
              <select
                id="offer-duration"
                className="select"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value) as 30 | 60)}
              >
                <option value={30}>30 minutes</option>
                <option value={60}>60 minutes</option>
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="offer-cost" className="field-label">
                Credit Cost (1–5)
              </label>
              <input
                id="offer-cost"
                type="number"
                className="input"
                value={creditCost}
                onChange={(e) => setCreditCost(e.target.value)}
              />
            </div>

            <div className="field-group full-span">
              <label htmlFor="offer-slot-picker" className="field-label">
                Upcoming Time Slots (Next 7 Days)
              </label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  id="offer-slot-picker"
                  type="datetime-local"
                  className="input"
                  value={slotInput}
                  onChange={(e) => setSlotInput(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ whiteSpace: 'nowrap' }}
                  onClick={addCustomSlot}
                >
                  <Plus size={15} />
                  Add Slot
                </button>
              </div>

              <div className="quick-slots" style={{ marginTop: '0.35rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => addOffsetSlot(3)}
                >
                  +3 Hours
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => addOffsetSlot(24)}
                >
                  +1 Day
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => addOffsetSlot(48)}
                >
                  +2 Days
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => addOffsetSlot(96)}
                >
                  +4 Days
                </button>
              </div>

              {slotTimes.length > 0 && (
                <div className="slot-chip-list">
                  {slotTimes.map((iso) => (
                    <div key={iso} className="slot-chip">
                      <span>{formatDateTime(iso)}</span>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        aria-label={`Remove slot ${formatDateTime(iso)}`}
                        onClick={() => removeSlot(iso)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="full-span">
              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%' }}
              >
                Publish Skill Offer
              </button>
            </div>
          </div>
        </form>

        {/* Right Column: Bookings on Mentor's Offers + Published Offers */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <div className="card" style={{ padding: '1.15rem' }}>
            <h3
              style={{
                margin: '0 0 0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                fontSize: '1.1rem',
              }}
            >
              <GraduationCap size={19} color="var(--accent)" />
              Bookings on Your Offers (Sorted by Start Time)
            </h3>

            {mentorBookings.length === 0 ? (
              <div className="empty-state" style={{ padding: '1.75rem 1rem' }}>
                <div className="empty-icon">
                  <Clock size={20} />
                </div>
                <h4 className="empty-title">No learner bookings yet</h4>
                <p className="empty-text">
                  When learners book slots on {activeMember.name}&apos;s offers, they will appear here sorted by start time.
                </p>
              </div>
            ) : (
              <div className="sessions-list">
                {mentorBookings.map((booking) => {
                  const hasStarted =
                    now.getTime() >= new Date(booking.startTime).getTime();

                  return (
                    <div
                      key={booking.id}
                      style={{
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-md)',
                        padding: '0.85rem',
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.75rem',
                        background: 'var(--surface-subtle)',
                      }}
                    >
                      <div style={{ flex: 1, minWidth: '220px' }}>
                        <div className="badges-row" style={{ marginBottom: '0.3rem' }}>
                          <span className="badge badge-cat mono">
                            {booking.id}
                          </span>
                          <span
                            className={`badge badge-${booking.status.toLowerCase()}`}
                          >
                            {booking.status}
                          </span>
                          <span className="badge badge-cost">
                            <Coins size={12} />
                            +{booking.creditCost} cr on completion
                          </span>
                        </div>

                        <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                          {booking.skillTitle}
                        </div>
                        <div
                          style={{
                            fontSize: '0.82rem',
                            color: 'var(--ink-muted)',
                            marginTop: '0.15rem',
                          }}
                        >
                          Learner: <strong>{booking.learnerName}</strong> •{' '}
                          {formatTimeRange(booking.startTime, booking.endTime)}{' '}
                          ({formatRelativeHint(booking.startTime, now)})
                        </div>
                      </div>

                      <div>
                        {booking.status === 'Booked' && (
                          <button
                            type="button"
                            className={`btn btn-sm ${
                              hasStarted ? 'btn-primary' : 'btn-secondary'
                            }`}
                            onClick={() => onCompleteBooking(booking.id)}
                          >
                            <CheckCircle size={14} />
                            Mark Completed
                          </button>
                        )}
                        {booking.status === 'Completed' && (
                          <span className="badge badge-completed">
                            +{booking.creditCost} Credits Earned
                          </span>
                        )}
                        {booking.status === 'Cancelled' && (
                          <span className="badge badge-cancelled">
                            Cancelled by Learner
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card" style={{ padding: '1.15rem' }}>
            <h3 style={{ margin: '0 0 0.75rem', fontSize: '1.02rem' }}>
              Your Published Offers ({myOffers.length})
            </h3>
            {myOffers.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.88rem' }}>
                You haven&apos;t published any skill offers yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                {myOffers.map((offer) => {
                  const openCount = getOpenSlots(offer, now).length;
                  return (
                    <div
                      key={offer.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.75rem',
                        padding: '0.6rem 0.75rem',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                          {offer.title}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                          {offer.category} • {offer.level} • {offer.duration}m •{' '}
                          {offer.creditCost} cr
                        </div>
                      </div>
                      <span
                        className={`badge ${
                          openCount === 0 ? 'badge-full' : 'badge-cat'
                        }`}
                      >
                        {openCount === 0
                          ? 'Fully Booked'
                          : `${openCount} open slot${openCount === 1 ? '' : 's'}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
