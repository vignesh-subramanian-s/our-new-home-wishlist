import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUp,
  CalendarHeart,
  Gift,
  Home,
  Search,
  Settings2,
  Share2,
  Sparkles,
} from 'lucide-react';
import { ContributionDialog } from './components/ContributionDialog';
import { ManageWishlistDialog } from './components/ManageWishlistDialog';
import { WishlistCard } from './components/WishlistCard';
import { INITIAL_REGISTRY } from './data/initialRegistry';
import type { Contribution, RegistryState, WishlistItem } from './types/wishlist';
import {
  loadRegistry,
  persistRegistry,
  submitContributionToStorage,
  type StorageMode,
} from './utils/storage';
import {
  formatMoney,
  formatWeddingDate,
  getDaysUntilWedding,
  getItemFunding,
} from './utils/validation';

type AvailabilityFilter = 'all' | 'online' | 'offline';
type StatusFilter = 'all' | 'open' | 'partial' | 'fulfilled';

export function App() {
  const [registry, setRegistry] = useState<RegistryState>(() => structuredClone(INITIAL_REGISTRY));
  const [storageMode, setStorageMode] = useState<StorageMode>('local');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [availabilityFilter, setAvailabilityFilter] = useState<AvailabilityFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [activeContributionItemId, setActiveContributionItemId] = useState<string | null>(null);
  const [isStudioOpen, setIsStudioOpen] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    let active = true;
    loadRegistry().then(({ state, mode }) => {
      if (!active) return;
      setRegistry(state);
      setStorageMode(mode);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 480);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(registry.items.map((item) => item.category)));
    return ['All', ...unique];
  }, [registry.items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registry.items.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;

      if (availabilityFilter === 'online' && item.purchaseMode === 'offline') return false;
      if (availabilityFilter === 'offline' && item.purchaseMode === 'online') return false;

      const { status } = getItemFunding(item);
      if (statusFilter === 'open' && status === 'fulfilled') return false;
      if (statusFilter === 'partial' && status !== 'partial') return false;
      if (statusFilter === 'fulfilled' && status !== 'fulfilled') return false;

      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.storeName || '').toLowerCase().includes(q) ||
        (item.offlineAddress || '').toLowerCase().includes(q)
      );
    });
  }, [registry.items, selectedCategory, availabilityFilter, statusFilter, searchQuery]);

  const summary = useMemo(() => {
    let totalTarget = 0;
    let totalFunded = 0;
    let fulfilledCount = 0;
    let totalPledges = 0;

    for (const item of registry.items) {
      const { funded, status } = getItemFunding(item);
      totalTarget += item.price;
      totalFunded += Math.min(funded, item.price);
      if (status === 'fulfilled') fulfilledCount += 1;
      totalPledges += item.contributions.length;
    }

    return { totalTarget, totalFunded, fulfilledCount, totalPledges };
  }, [registry.items]);

  const activeContributionItem = useMemo(
    () => registry.items.find((i) => i.id === activeContributionItemId) ?? null,
    [registry.items, activeContributionItemId]
  );

  const handleContributeSubmit = useCallback(
    async (itemId: string, contribution: Contribution) => {
      const { nextState, mode } = await submitContributionToStorage(registry, itemId, contribution);
      setRegistry(nextState);
      setStorageMode(mode);
      showToast(`Thank you, ${contribution.guestName}! Your gift pledge is saved.`);
    },
    [registry, showToast]
  );

  const handleUpdateRegistry = useCallback(
    async (nextState: RegistryState) => {
      setRegistry(nextState);
      const mode = await persistRegistry(nextState);
      setStorageMode(mode);
      showToast('Wishlist updated.');
    },
    [showToast]
  );

  const handleResetDemo = useCallback(async () => {
    const fresh = structuredClone(INITIAL_REGISTRY);
    setRegistry(fresh);
    const mode = await persistRegistry(fresh);
    setStorageMode(mode);
    showToast('Wishlist reset to starter defaults.');
  }, [showToast]);

  const handleCopyAddress = useCallback(
    async (address: string) => {
      try {
        await navigator.clipboard.writeText(address);
        showToast('Store address copied to clipboard.');
      } catch {
        showToast('Copy failed — you can select and copy the address manually.');
      }
    },
    [showToast]
  );

  const handleSharePage = useCallback(async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: registry.settings.coupleTitle,
          text: `Browse our wedding & new home wishlist for ${formatWeddingDate(registry.settings.weddingDate)}!`,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or share unsupported — fall through to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Wishlist link copied — ready to share with guests!');
    } catch {
      showToast('Copy the URL from your browser bar to share.');
    }
  }, [registry.settings.coupleTitle, registry.settings.weddingDate, showToast]);

  const daysRemaining = getDaysUntilWedding(registry.settings.weddingDate);
  const formattedDate = formatWeddingDate(registry.settings.weddingDate);

  return (
    <>
      <header className="site-topbar">
        <div className="container topbar-inner">
          <div className="brand-mark">
            <span className="brand-monogram" aria-hidden="true">
              ♥
            </span>
            <span>{registry.settings.coupleTitle}</span>
          </div>

          <div className="topbar-actions">
            <span className="pill-badge pill-badge--accent">
              <CalendarHeart size={14} aria-hidden="true" />
              {formattedDate}
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleSharePage}>
              <Share2 size={14} aria-hidden="true" />
              Share Link
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setIsStudioOpen(true)}
            >
              <Settings2 size={14} aria-hidden="true" />
              Manage Wishlist
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-heading">
          <div className="container">
            <div className="hero-card">
              <div>
                <div className="hero-eyebrow">
                  <span className="pill-badge pill-badge--sage">
                    <Home size={13} aria-hidden="true" />
                    {registry.settings.newHomeCity}
                  </span>
                  <span className="pill-badge">No Guest Login Needed</span>
                </div>

                <h1 id="hero-heading" className="hero-title">
                  Building Our New Home Together
                </h1>

                <p className="hero-subtitle">{registry.settings.welcomeMessage}</p>

                <div className="hero-how" aria-label="How gifting works">
                  <span className="hero-step">
                    <Sparkles size={14} color="var(--accent-terracotta)" aria-hidden="true" />
                    1. Pick any item below
                  </span>
                  <span className="hero-step">
                    <Gift size={14} color="var(--accent-terracotta)" aria-hidden="true" />
                    2. Cover full or partial (Cash / Gift Card / Direct)
                  </span>
                  <span className="hero-step">
                    <CalendarHeart size={14} color="var(--accent-terracotta)" aria-hidden="true" />
                    3. Enter your name &amp; relation — done!
                  </span>
                </div>
              </div>

              <aside className="hero-stats-panel" aria-label="Wedding countdown and wishlist summary">
                <div className="countdown-box">
                  <div>
                    <div className="countdown-days">
                      {daysRemaining > 0 ? daysRemaining : daysRemaining === 0 ? 'Today!' : '♥'}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
                      {daysRemaining > 0 ? 'days to go' : 'Wedding celebration'}
                    </div>
                  </div>
                  <div className="countdown-label">
                    <strong>{formattedDate}</strong>
                    <div>Wedding Day</div>
                  </div>
                </div>

                <div className="stats-grid">
                  <div className="stat-cell">
                    <span className="stat-value">{registry.items.length}</span>
                    <span className="stat-label">Total Wishes</span>
                  </div>
                  <div className="stat-cell">
                    <span className="stat-value">
                      {formatMoney(summary.totalFunded, registry.settings.currency)}
                    </span>
                    <span className="stat-label">Gifted So Far</span>
                  </div>
                  <div className="stat-cell">
                    <span className="stat-value">{summary.totalPledges}</span>
                    <span className="stat-label">Guest Pledges</span>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </section>

        <div className="filter-bar-wrap">
          <div className="container filter-controls">
            <div className="filter-top-row">
              <search className="search-box">
                <Search size={16} className="search-box-icon" aria-hidden="true" />
                <input
                  type="search"
                  className="search-input"
                  aria-label="Search wishlist items, stores, or addresses"
                  placeholder="Search items, stores, or locations…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </search>

              <div className="select-filters">
                <select
                  aria-label="Filter by availability"
                  className="pill-select"
                  value={availabilityFilter}
                  onChange={(e) => setAvailabilityFilter(e.target.value as AvailabilityFilter)}
                >
                  <option value="all">Online &amp; In-Store</option>
                  <option value="online">Online Link Available</option>
                  <option value="offline">In-Store / Address Available</option>
                </select>

                <select
                  aria-label="Filter by funding status"
                  className="pill-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                >
                  <option value="all">All Statuses</option>
                  <option value="open">Open for Contribution</option>
                  <option value="partial">Partially Funded</option>
                  <option value="fulfilled">Fully Gifted</option>
                </select>
              </div>
            </div>

            <div className="category-rail" role="group" aria-label="Filter by category">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className="category-chip"
                  aria-pressed={selectedCategory === cat}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat === 'All' ? 'All Wishes' : cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        <section className="wishlist-section" aria-label="Wedding wishlist items">
          <div className="container">
            <div className="section-meta-bar">
              <span>
                Showing <strong>{filteredItems.length}</strong> of {registry.items.length} wishes
              </span>
              <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                {storageMode === 'server'
                  ? 'Live shared storage connected'
                  : 'Browser storage active (ready for web hosting)'}
              </span>
            </div>

            {filteredItems.length === 0 ? (
              <div className="empty-state">
                <p style={{ margin: 0, fontWeight: 600 }}>No wishlist items match those filters.</p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                    setAvailabilityFilter('all');
                    setStatusFilter('all');
                  }}
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="wishlist-grid">
                {filteredItems.map((item) => (
                  <WishlistCard
                    key={item.id}
                    item={item}
                    currency={registry.settings.currency}
                    onContribute={(selected) => setActiveContributionItemId(selected.id)}
                    onCopyAddress={handleCopyAddress}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <strong>{registry.settings.coupleTitle}</strong> · {formattedDate}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
            <span>No guest login required · Open to family &amp; friends</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setIsStudioOpen(true)}
            >
              Couple’s Studio
            </button>
          </div>
        </div>
      </footer>

      {showBackToTop && (
        <button
          type="button"
          className="btn btn-secondary btn-sm back-to-top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll back to top"
        >
          <ArrowUp size={15} aria-hidden="true" />
          Top
        </button>
      )}

      {toastMessage && (
        <div className="toast-banner" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}

      <ContributionDialog
        item={activeContributionItem}
        settings={registry.settings}
        onClose={() => setActiveContributionItemId(null)}
        onSubmitContribution={handleContributeSubmit}
      />

      <ManageWishlistDialog
        isOpen={isStudioOpen}
        registry={registry}
        onClose={() => setIsStudioOpen(false)}
        onUpdateRegistry={handleUpdateRegistry}
        onResetDemo={handleResetDemo}
      />
    </>
  );
}
export default App;
