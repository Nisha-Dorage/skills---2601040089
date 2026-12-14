import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  Clock,
  Coins,
  Search,
  Sparkles,
  Star,
  UserCheck,
} from 'lucide-react';
import { Member, Offer, SkillCategory, SkillLevel } from '../types';
import { SKILL_CATEGORIES, SKILL_LEVELS } from '../seed';
import { getOpenSlots, TWO_HOURS_MS } from '../engine';
import { formatDateTime, formatRelativeHint } from '../utils/format';

type SortOption = 'rating-desc' | 'cost-asc' | 'cost-desc' | 'slots-desc';

interface MarketplaceViewProps {
  offers: Offer[];
  activeMember: Member;
  now: Date;
  onBookSlot: (offerId: string, slotId: string) => void;
}

export const MarketplaceView: React.FC<MarketplaceViewProps> = ({
  offers,
  activeMember,
  now,
  onBookSlot,
}) => {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | SkillCategory>('All');
  const [levelFilter, setLevelFilter] = useState<'All' | SkillLevel>('All');
  const [sortBy, setSortBy] = useState<SortOption>('rating-desc');
  const [selectedSlots, setSelectedSlots] = useState<Record<string, string>>({});

  const filteredOffers = useMemo(() => {
    const q = query.trim().toLowerCase();

    const list = offers.filter((offer) => {
      if (categoryFilter !== 'All' && offer.category !== categoryFilter) {
        return false;
      }
      if (levelFilter !== 'All' && offer.level !== levelFilter) {
        return false;
      }
      if (q) {
        const matchTitle = offer.title.toLowerCase().includes(q);
        const matchMentor = offer.mentorName.toLowerCase().includes(q);
        if (!matchTitle && !matchMentor) {
          return false;
        }
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'cost-asc') {
        return a.creditCost - b.creditCost || b.averageRating - a.averageRating;
      }
      if (sortBy === 'cost-desc') {
        return b.creditCost - a.creditCost || b.averageRating - a.averageRating;
      }
      if (sortBy === 'slots-desc') {
        const aSlots = getOpenSlots(a, now).length;
        const bSlots = getOpenSlots(b, now).length;
        return bSlots - aSlots || b.averageRating - a.averageRating;
      }
      // rating-desc
      return b.averageRating - a.averageRating || b.ratingCount - a.ratingCount;
    });

    return sorted;
  }, [offers, query, categoryFilter, levelFilter, sortBy, now]);

  const clearFilters = () => {
    setQuery('');
    setCategoryFilter('All');
    setLevelFilter('All');
    setSortBy('rating-desc');
  };

  return (
    <section aria-labelledby="marketplace-heading">
      <div className="section-header">
        <div>
          <h2 id="marketplace-heading" className="section-title">
            Skill Marketplace
          </h2>
          <p className="section-desc">
            Browse peer-taught sessions across campus. Spend time credits to learn, earn credits when you teach.
          </p>
        </div>
        <div className="badge badge-cat">
          Showing {filteredOffers.length} of {offers.length} offers
        </div>
      </div>

      {/* Search, Filters & Sort */}
      <div className="card filters-bar">
        <div className="field-group">
          <label htmlFor="market-search" className="field-label">
            Search Skill or Mentor
          </label>
          <div className="search-wrap">
            <Search size={16} className="search-icon" />
            <input
              id="market-search"
              type="text"
              className="input search-input"
              placeholder="e.g. TypeScript, Figma, Priya..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="field-group">
          <label htmlFor="market-category" className="field-label">
            Category
          </label>
          <select
            id="market-category"
            className="select"
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as 'All' | SkillCategory)
            }
          >
            <option value="All">All Categories</option>
            {SKILL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="market-level" className="field-label">
            Level
          </label>
          <select
            id="market-level"
            className="select"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as 'All' | SkillLevel)}
          >
            <option value="All">All Levels</option>
            {SKILL_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="market-sort" className="field-label">
            Sort By
          </label>
          <select
            id="market-sort"
            className="select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
          >
            <option value="rating-desc">Average Rating (High → Low)</option>
            <option value="cost-asc">Credit Cost (Low → High)</option>
            <option value="cost-desc">Credit Cost (High → Low)</option>
            <option value="slots-desc">Most Open Slots</option>
          </select>
        </div>
      </div>

      {filteredOffers.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">
            <Sparkles size={22} />
          </div>
          <h3 className="empty-title">No matching skill offers</h3>
          <p className="empty-text">
            No offers matched your current search or filter combination. Try clearing filters to view all {offers.length} peer offers.
          </p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={clearFilters}
          >
            Clear Search &amp; Filters
          </button>
        </div>
      ) : (
        <div className="offers-grid">
          {filteredOffers.map((offer) => {
            const openSlots = getOpenSlots(offer, now);
            const isFullyBooked = openSlots.length === 0;
            const isOwnOffer = offer.mentorId === activeMember.id;
            const selectedSlotId =
              selectedSlots[offer.id] &&
              openSlots.some((s) => s.id === selectedSlots[offer.id])
                ? selectedSlots[offer.id]
                : openSlots[0]?.id ?? '';

            return (
              <article key={offer.id} className="card offer-card">
                <div className="offer-top-row">
                  <div className="badges-row">
                    <span className="badge badge-cat">{offer.category}</span>
                    <span className={`badge badge-level-${offer.level}`}>
                      {offer.level}
                    </span>
                    {isOwnOffer && (
                      <span className="badge badge-own">Your Offer</span>
                    )}
                  </div>
                  <span className="badge badge-cost">
                    <Coins size={13} />
                    {offer.creditCost} {offer.creditCost === 1 ? 'Credit' : 'Credits'}
                  </span>
                </div>

                <div>
                  <h3 className="offer-title">{offer.title}</h3>
                  <p className="offer-desc">{offer.description}</p>
                </div>

                <div className="offer-meta">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <UserCheck size={14} />
                    <strong>{offer.mentorName}</strong>
                    <span className="mono" style={{ fontSize: '0.75rem' }}>
                      ({offer.mentorId})
                    </span>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.65rem' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Clock size={14} />
                      {offer.duration}m
                    </span>
                    <span className="rating-inline">
                      <Star size={14} fill="#d97706" color="#d97706" />
                      {offer.ratingCount > 0
                        ? `${offer.averageRating.toFixed(1)} (${offer.ratingCount})`
                        : 'New (0)'}
                    </span>
                  </span>
                </div>

                <div className="slots-section">
                  <div className="slots-header">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      <CalendarClock size={14} />
                      Upcoming Slots (Next 7 Days)
                    </span>
                    {isFullyBooked ? (
                      <span className="badge badge-full">Fully Booked</span>
                    ) : (
                      <span>
                        {openSlots.length} open {openSlots.length === 1 ? 'slot' : 'slots'}
                      </span>
                    )}
                  </div>

                  {isFullyBooked ? (
                    <p
                      style={{
                        margin: 0,
                        fontSize: '0.82rem',
                        color: 'var(--ink-muted)',
                      }}
                    >
                      All upcoming slots are currently taken. Check back later or choose another mentor.
                    </p>
                  ) : (
                    <div className="slot-pills">
                      {openSlots.map((slot) => {
                        const isSelected = slot.id === selectedSlotId;
                        const withinTwoHours =
                          new Date(slot.startTime).getTime() - now.getTime() <
                          TWO_HOURS_MS;
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            className={`slot-pill ${isSelected ? 'selected' : ''}`}
                            onClick={() =>
                              setSelectedSlots((prev) => ({
                                ...prev,
                                [offer.id]: slot.id,
                              }))
                            }
                          >
                            <span>{formatDateTime(slot.startTime)}</span>
                            <span className="slot-hint">
                              {formatRelativeHint(slot.startTime, now)}
                              {withinTwoHours ? ' • <2h' : ''}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ width: '100%', marginTop: '0.25rem' }}
                    disabled={isFullyBooked || !selectedSlotId}
                    onClick={() => onBookSlot(offer.id, selectedSlotId)}
                  >
                    {isFullyBooked
                      ? 'Fully Booked'
                      : isOwnOffer
                      ? 'Book Session (Your Offer)'
                      : `Book Selected Slot • ${offer.creditCost} cr`}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
