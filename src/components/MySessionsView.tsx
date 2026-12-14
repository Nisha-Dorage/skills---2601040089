import React, { useMemo, useState } from 'react';
import { CalendarX2, Clock, Coins, Star } from 'lucide-react';
import { Booking, BookingStatus, Member } from '../types';
import { MAX_ACTIVE_BOOKINGS, TWO_HOURS_MS } from '../engine';
import { formatRelativeHint, formatTimeRange } from '../utils/format';

interface MySessionsViewProps {
  bookings: Booking[];
  activeMember: Member;
  now: Date;
  onCancelBooking: (bookingId: string) => void;
  onRateBooking: (bookingId: string, score: number) => void;
  onNavigateMarketplace: () => void;
}

export const MySessionsView: React.FC<MySessionsViewProps> = ({
  bookings,
  activeMember,
  now,
  onCancelBooking,
  onRateBooking,
  onNavigateMarketplace,
}) => {
  const [statusFilter, setStatusFilter] = useState<'All' | BookingStatus>('All');
  const [draftRatings, setDraftRatings] = useState<Record<string, number>>({});

  const myBookings = useMemo(() => {
    return [...bookings]
      .filter((b) => b.learnerId === activeMember.id)
      .sort(
        (a, b) =>
          new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
      );
  }, [bookings, activeMember.id]);

  const activeCount = useMemo(
    () => myBookings.filter((b) => b.status === 'Booked').length,
    [myBookings]
  );

  const visibleBookings = useMemo(() => {
    if (statusFilter === 'All') return myBookings;
    return myBookings.filter((b) => b.status === statusFilter);
  }, [myBookings, statusFilter]);

  return (
    <section aria-labelledby="sessions-heading">
      <div className="section-header">
        <div>
          <h2 id="sessions-heading" className="section-title">
            My Learning Sessions
          </h2>
          <p className="section-desc">
            Track your booked sessions, cancel within policy windows, and rate completed sessions.
          </p>
        </div>

        <div className="badges-row">
          <span className="badge badge-booked">
            Active Bookings: {activeCount} / {MAX_ACTIVE_BOOKINGS}
          </span>
        </div>
      </div>

      {/* Filter pills */}
      <div
        className="badges-row"
        style={{ marginBottom: '1rem' }}
        role="tablist"
        aria-label="Filter sessions by status"
      >
        {(['All', 'Booked', 'Completed', 'Cancelled'] as const).map((status) => {
          const count =
            status === 'All'
              ? myBookings.length
              : myBookings.filter((b) => b.status === status).length;
          return (
            <button
              key={status}
              type="button"
              role="tab"
              aria-selected={statusFilter === status}
              className={`btn btn-sm ${
                statusFilter === status ? 'btn-primary' : 'btn-secondary'
              }`}
              onClick={() => setStatusFilter(status)}
            >
              {status} ({count})
            </button>
          );
        })}
      </div>

      {visibleBookings.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">
            <CalendarX2 size={22} />
          </div>
          <h3 className="empty-title">
            {myBookings.length === 0
              ? 'No learning sessions yet'
              : `No ${statusFilter.toLowerCase()} sessions`}
          </h3>
          <p className="empty-text">
            {myBookings.length === 0
              ? `${activeMember.name} hasn't booked any skill sessions yet. Head to the Marketplace to book a slot.`
              : `Switch filter tabs above to view other session statuses.`}
          </p>
          {myBookings.length === 0 && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={onNavigateMarketplace}
            >
              Browse Skill Marketplace
            </button>
          )}
        </div>
      ) : (
        <div className="sessions-list">
          {visibleBookings.map((booking) => {
            const msUntilStart =
              new Date(booking.startTime).getTime() - now.getTime();
            const isFullRefund = msUntilStart >= TWO_HOURS_MS;
            const previewRefund = isFullRefund
              ? booking.creditCost
              : Math.floor(booking.creditCost * 0.5);
            const selectedRating = draftRatings[booking.id] ?? 5;

            return (
              <article key={booking.id} className="card session-card">
                <div className="session-main">
                  <div className="badges-row">
                    <span className="badge badge-cat mono">{booking.id}</span>
                    <span
                      className={`badge badge-${booking.status.toLowerCase()}`}
                    >
                      {booking.status}
                    </span>
                    <span className="badge badge-cost">
                      <Coins size={12} />
                      {booking.creditCost}{' '}
                      {booking.creditCost === 1 ? 'credit' : 'credits'}
                    </span>
                  </div>

                  <h3 className="offer-title">{booking.skillTitle}</h3>

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '0.9rem',
                      fontSize: '0.85rem',
                      color: 'var(--ink-muted)',
                    }}
                  >
                    <span>
                      Mentor: <strong>{booking.mentorName}</strong>
                    </span>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                      }}
                    >
                      <Clock size={14} />
                      {formatTimeRange(booking.startTime, booking.endTime)} (
                      {formatRelativeHint(booking.startTime, now)})
                    </span>
                  </div>

                  {booking.status === 'Booked' && (
                    <div
                      style={{
                        fontSize: '0.8rem',
                        color: isFullRefund ? 'var(--emerald)' : 'var(--amber)',
                        fontWeight: 600,
                      }}
                    >
                      {isFullRefund
                        ? `≥2h before start: cancelling now gives 100% refund (+${previewRefund} cr)`
                        : `<2h before start: cancelling now gives 50% rounded-down refund (+${previewRefund} cr)`}
                    </div>
                  )}

                  {booking.status === 'Cancelled' && (
                    <div
                      style={{
                        fontSize: '0.82rem',
                        color: 'var(--ink-muted)',
                      }}
                    >
                      Refunded{' '}
                      <strong className="mono">
                        +{booking.refundAmount ?? 0}
                      </strong>{' '}
                      credit{(booking.refundAmount ?? 0) === 1 ? '' : 's'}
                    </div>
                  )}
                </div>

                <div className="session-actions">
                  {booking.status === 'Booked' && (
                    <button
                      type="button"
                      className="btn btn-danger-outline"
                      onClick={() => onCancelBooking(booking.id)}
                    >
                      Cancel Session
                    </button>
                  )}

                  {booking.status === 'Completed' && booking.rating === null && (
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: '0.5rem',
                      }}
                    >
                      <div
                        className="star-picker"
                        role="group"
                        aria-label={`Rate ${booking.skillTitle} from 1 to 5 stars`}
                      >
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            className={`star-btn ${
                              star <= selectedRating ? 'filled' : ''
                            }`}
                            aria-label={`${star} star${star === 1 ? '' : 's'}`}
                            onClick={() =>
                              setDraftRatings((prev) => ({
                                ...prev,
                                [booking.id]: star,
                              }))
                            }
                          >
                            <Star
                              size={18}
                              fill={
                                star <= selectedRating ? '#d97706' : 'none'
                              }
                            />
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() =>
                          onRateBooking(booking.id, selectedRating)
                        }
                      >
                        Submit {selectedRating}/5 Rating
                      </button>
                    </div>
                  )}

                  {booking.status === 'Completed' && booking.rating !== null && (
                    <span className="badge badge-completed">
                      <Star size={13} fill="#15803d" color="#15803d" />
                      Rated {booking.rating} / 5
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
