import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  Coins,
  Compass,
  GraduationCap,
  RotateCcw,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import { SkillSwapState } from './types';
import {
  bookSession,
  cancelBooking,
  completeBooking,
  createOffer,
  CreateOfferInput,
  getActiveBookedCount,
  getActiveMember,
  loadState,
  rateBooking,
  resetDemoData,
  setActiveMember,
} from './engine';
import { MarketplaceView } from './components/MarketplaceView';
import { WalletView } from './components/WalletView';
import { MySessionsView } from './components/MySessionsView';
import { MentorDeskView } from './components/MentorDeskView';

type TabId = 'marketplace' | 'wallet' | 'sessions' | 'mentor';

interface FeedbackState {
  type: 'success' | 'error';
  text: string;
}

export function App() {
  const [state, setState] = useState<SkillSwapState>(() => loadState(new Date()));
  const [activeTab, setActiveTab] = useState<TabId>('marketplace');
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());

  // Keep relative time hints and real-time checks up to date using real system time
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 15_000);
    return () => window.clearInterval(timer);
  }, []);

  const activeMember = getActiveMember(state);
  const activeBookedCount = getActiveBookedCount(state, activeMember.id);
  const mentorPendingCount = state.bookings.filter(
    (b) => b.mentorId === activeMember.id && b.status === 'Booked'
  ).length;

  const handleSwitchMember = (memberId: string) => {
    const next = setActiveMember(state, memberId);
    setState(next);
    const chosen = getActiveMember(next);
    setFeedback({
      type: 'success',
      text: `Switched demo perspective to ${chosen.name} (${chosen.balance} credits available).`,
    });
  };

  const handleResetDemo = () => {
    const currentNow = new Date();
    setNow(currentNow);
    const fresh = resetDemoData(currentNow);
    setState(fresh);
    setFeedback({
      type: 'success',
      text: 'Demo data restored to initial seed offers, members, bookings, and ledger entries.',
    });
  };

  const handleBookSlot = (offerId: string, slotId: string) => {
    const currentNow = new Date();
    setNow(currentNow);
    const result = bookSession(state, activeMember.id, offerId, slotId, currentNow);
    setState(result.state);
    setFeedback({
      type: result.ok ? 'success' : 'error',
      text: result.ok ? result.message! : result.error!,
    });
  };

  const handleCancelBooking = (bookingId: string) => {
    const currentNow = new Date();
    setNow(currentNow);
    const result = cancelBooking(state, activeMember.id, bookingId, currentNow);
    setState(result.state);
    setFeedback({
      type: result.ok ? 'success' : 'error',
      text: result.ok ? result.message! : result.error!,
    });
  };

  const handleRateBooking = (bookingId: string, score: number) => {
    const currentNow = new Date();
    setNow(currentNow);
    const result = rateBooking(state, activeMember.id, bookingId, score, currentNow);
    setState(result.state);
    setFeedback({
      type: result.ok ? 'success' : 'error',
      text: result.ok ? result.message! : result.error!,
    });
  };

  const handleCompleteBooking = (bookingId: string) => {
    const currentNow = new Date();
    setNow(currentNow);
    const result = completeBooking(state, activeMember.id, bookingId, currentNow);
    setState(result.state);
    setFeedback({
      type: result.ok ? 'success' : 'error',
      text: result.ok ? result.message! : result.error!,
    });
  };

  const handleCreateOffer = (input: CreateOfferInput): boolean => {
    const currentNow = new Date();
    setNow(currentNow);
    const result = createOffer(state, activeMember.id, input, currentNow);
    setState(result.state);
    setFeedback({
      type: result.ok ? 'success' : 'error',
      text: result.ok ? result.message! : result.error!,
    });
    return result.ok;
  };

  return (
    <div className="app-shell">
      {/* Prominent Top Roll Number Banner */}
      <div className="top-banner">
        <div className="top-banner-inner">
          <div className="roll-pill">
            <span>Roll Number:</span>
            <span className="roll-value">2601040089</span>
          </div>
          <span className="banner-tagline">
            SkillSwap • Peer Skill Exchange &amp; Time-Credit Platform (No Sign-In Demo Mode)
          </span>
        </div>
      </div>

      {/* Main Sticky Header & Navigation */}
      <header className="site-header">
        <div className="header-main">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <Sparkles size={21} />
            </div>
            <div>
              <h1 className="brand-title">SkillSwap</h1>
              <p className="brand-sub">Learn &amp; teach with time credits</p>
            </div>
          </div>

          <div className="header-controls">
            <div className="member-switcher">
              <div
                className="member-avatar"
                style={{ backgroundColor: activeMember.avatarColor }}
                aria-hidden="true"
              >
                {activeMember.name.charAt(0)}
              </div>
              <label
                htmlFor="member-switcher"
                style={{
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  color: 'var(--ink-muted)',
                }}
              >
                Member:
              </label>
              <select
                id="member-switcher"
                className="member-select"
                value={activeMember.id}
                onChange={(e) => handleSwitchMember(e.target.value)}
              >
                {state.members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.balance} cr)
                  </option>
                ))}
              </select>
            </div>

            <div className="credit-chip" title="Current time-credit balance">
              <Coins size={15} />
              <span>{activeMember.balance} Credits</span>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleResetDemo}
            >
              <RotateCcw size={14} />
              Reset Demo Data
            </button>
          </div>
        </div>

        <nav className="nav-bar-wrap" aria-label="Primary navigation">
          <div className="nav-tabs">
            <button
              type="button"
              className={`nav-tab ${activeTab === 'marketplace' ? 'active' : ''}`}
              onClick={() => setActiveTab('marketplace')}
            >
              <Compass size={16} />
              Marketplace
              <span className="nav-count">{state.offers.length}</span>
            </button>

            <button
              type="button"
              className={`nav-tab ${activeTab === 'wallet' ? 'active' : ''}`}
              onClick={() => setActiveTab('wallet')}
            >
              <Wallet size={16} />
              Wallet
              <span className="nav-count">{activeMember.balance} cr</span>
            </button>

            <button
              type="button"
              className={`nav-tab ${activeTab === 'sessions' ? 'active' : ''}`}
              onClick={() => setActiveTab('sessions')}
            >
              <CalendarCheck2 size={16} />
              My Sessions
              <span className="nav-count">{activeBookedCount}/3</span>
            </button>

            <button
              type="button"
              className={`nav-tab ${activeTab === 'mentor' ? 'active' : ''}`}
              onClick={() => setActiveTab('mentor')}
            >
              <GraduationCap size={16} />
              Mentor Desk
              <span className="nav-count">{mentorPendingCount}</span>
            </button>
          </div>
        </nav>
      </header>

      <main className="main-content">
        {feedback && (
          <div
            role="alert"
            className={`alert ${
              feedback.type === 'success' ? 'alert-success' : 'alert-error'
            }`}
          >
            <div className="alert-body">
              {feedback.type === 'success' ? (
                <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
              ) : (
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              className="alert-close"
              aria-label="Dismiss notification"
              onClick={() => setFeedback(null)}
            >
              <X size={16} />
            </button>
          </div>
        )}

        {activeTab === 'marketplace' && (
          <MarketplaceView
            offers={state.offers}
            activeMember={activeMember}
            now={now}
            onBookSlot={handleBookSlot}
          />
        )}

        {activeTab === 'wallet' && (
          <WalletView state={state} activeMember={activeMember} />
        )}

        {activeTab === 'sessions' && (
          <MySessionsView
            bookings={state.bookings}
            activeMember={activeMember}
            now={now}
            onCancelBooking={handleCancelBooking}
            onRateBooking={handleRateBooking}
            onNavigateMarketplace={() => setActiveTab('marketplace')}
          />
        )}

        {activeTab === 'mentor' && (
          <MentorDeskView
            offers={state.offers}
            bookings={state.bookings}
            activeMember={activeMember}
            now={now}
            onCreateOffer={handleCreateOffer}
            onCompleteBooking={handleCompleteBooking}
          />
        )}
      </main>

      <footer
        style={{
          borderTop: '1px solid var(--border)',
          background: 'var(--surface)',
          padding: '0.9rem 1.25rem',
          fontSize: '0.8rem',
          color: 'var(--ink-muted)',
        }}
      >
        <div
          style={{
            maxWidth: '1200px',
            margin: '0 auto',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: '0.5rem',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <BookOpen size={14} />
            SkillSwap Peer Time-Credit Platform • Roll No. <strong>2601040089</strong>
          </span>
          <span>
            Active Member: <strong>{activeMember.name}</strong> ({activeMember.major},{' '}
            {activeMember.year}) • State persisted in localStorage
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;
