import React, { useMemo } from 'react';
import { ArrowDownLeft, ArrowUpRight, CheckCircle2, Coins, Receipt } from 'lucide-react';
import { LedgerEntry, Member, SkillSwapState } from '../types';
import { verifyLedgerInvariant } from '../engine';
import { formatDateTime } from '../utils/format';

interface WalletViewProps {
  state: SkillSwapState;
  activeMember: Member;
}

export const WalletView: React.FC<WalletViewProps> = ({ state, activeMember }) => {
  const memberLedger = useMemo(() => {
    return [...state.ledger]
      .filter((e) => e.memberId === activeMember.id)
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
  }, [state.ledger, activeMember.id]);

  const stats = useMemo(() => {
    let earned = 0;
    let refunded = 0;
    let spent = 0;
    let ledgerSum = 0;
    for (const entry of memberLedger) {
      ledgerSum += entry.delta;
      if (entry.type === 'earning') earned += entry.delta;
      else if (entry.type === 'refund') refunded += entry.delta;
      else if (entry.type === 'booking') spent += Math.abs(entry.delta);
    }
    return { earned, refunded, spent, ledgerSum };
  }, [memberLedger]);

  const invariant = useMemo(() => verifyLedgerInvariant(state), [state]);

  const badgeClassForType = (type: LedgerEntry['type']) => {
    if (type === 'earning') return 'badge badge-completed';
    if (type === 'refund') return 'badge badge-booked';
    return 'badge badge-cancelled';
  };

  return (
    <section aria-labelledby="wallet-heading">
      <div className="section-header">
        <div>
          <h2 id="wallet-heading" className="section-title">
            Credit Wallet &amp; Ledger
          </h2>
          <p className="section-desc">
            Viewing time-credit balance and immutable transaction ledger for{' '}
            <strong>{activeMember.name}</strong>.
          </p>
        </div>
        <div
          className={`badge ${
            invariant.valid ? 'badge-completed' : 'badge-cancelled'
          }`}
        >
          <CheckCircle2 size={14} />
          {invariant.valid
            ? `Invariant Verified: ${activeMember.startingCredits} + (${
                stats.ledgerSum >= 0 ? `+${stats.ledgerSum}` : stats.ledgerSum
              }) = ${activeMember.balance} cr`
            : 'Ledger Mismatch'}
        </div>
      </div>

      <div className="stats-grid">
        <div className="card stat-card">
          <div className="stat-label">Current Balance</div>
          <div className="stat-value" style={{ color: 'var(--accent)' }}>
            {activeMember.balance} Credits
          </div>
          <div className="stat-sub">
            Started with {activeMember.startingCredits} credits
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-label">Total Earned (Teaching)</div>
          <div className="stat-value" style={{ color: 'var(--emerald)' }}>
            +{stats.earned}
          </div>
          <div className="stat-sub">Credited when mentor marks Completed</div>
        </div>

        <div className="card stat-card">
          <div className="stat-label">Total Spent (Bookings)</div>
          <div className="stat-value" style={{ color: 'var(--rose)' }}>
            -{stats.spent}
          </div>
          <div className="stat-sub">Deducted immediately on booking</div>
        </div>

        <div className="card stat-card">
          <div className="stat-label">Total Refunded</div>
          <div className="stat-value" style={{ color: 'var(--sky)' }}>
            +{stats.refunded}
          </div>
          <div className="stat-sub">100% ≥2h prior • 50% rounded down &lt;2h</div>
        </div>
      </div>

      <div className="card">
        {memberLedger.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <Receipt size={22} />
            </div>
            <h3 className="empty-title">No ledger transactions yet</h3>
            <p className="empty-text">
              {activeMember.name} still has the initial {activeMember.startingCredits}{' '}
              credits. Book a skill session or complete a mentoring session to record ledger entries.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date &amp; Time</th>
                  <th>Event</th>
                  <th>Booking Ref</th>
                  <th>Details</th>
                  <th>Credit Delta</th>
                  <th>Balance After</th>
                </tr>
              </thead>
              <tbody>
                {memberLedger.map((entry) => (
                  <tr key={entry.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {formatDateTime(entry.timestamp)}
                    </td>
                    <td>
                      <span className={badgeClassForType(entry.type)}>
                        {entry.type === 'booking' && <ArrowUpRight size={12} />}
                        {entry.type !== 'booking' && <ArrowDownLeft size={12} />}
                        {entry.type}
                      </span>
                    </td>
                    <td>
                      <span className="mono" style={{ fontWeight: 600 }}>
                        {entry.bookingId}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{entry.skillTitle}</div>
                      <div
                        style={{
                          fontSize: '0.8rem',
                          color: 'var(--ink-muted)',
                        }}
                      >
                        {entry.description}
                      </div>
                    </td>
                    <td>
                      <span
                        className={`mono ${
                          entry.delta > 0
                            ? 'delta-pos'
                            : entry.delta < 0
                            ? 'delta-neg'
                            : 'delta-zero'
                        }`}
                      >
                        {entry.delta > 0 ? `+${entry.delta}` : entry.delta}
                      </span>
                    </td>
                    <td>
                      <span
                        className="mono"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                          fontWeight: 600,
                        }}
                      >
                        <Coins size={13} color="#b45309" />
                        {entry.balanceAfter}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
