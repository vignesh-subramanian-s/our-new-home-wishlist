import {
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Gift,
  Heart,
  MapPin,
  Store,
} from 'lucide-react';
import type { CoupleSettings, WishlistItem } from '../types/wishlist';
import {
  buildGoogleMapsSearchUrl,
  formatMoney,
  getHostnameLabel,
  getItemFunding,
} from '../utils/validation';
import { ProductArtwork } from './ProductArtwork';

interface WishlistCardProps {
  item: WishlistItem;
  currency: CoupleSettings['currency'];
  onContribute: (item: WishlistItem) => void;
  onCopyAddress: (address: string) => void;
}

const METHOD_LABEL: Record<string, string> = {
  cash: 'Cash',
  'gift-card': 'Gift Card',
  'direct-purchase': 'Buying Directly',
};

export function WishlistCard({
  item,
  currency,
  onContribute,
  onCopyAddress,
}: WishlistCardProps) {
  const { funded, remaining, percent, status } = getItemFunding(item);
  const hasOnline =
    (item.purchaseMode === 'online' || item.purchaseMode === 'both') && Boolean(item.onlineUrl);
  const hasOffline =
    (item.purchaseMode === 'offline' || item.purchaseMode === 'both') &&
    Boolean(item.offlineAddress);

  const availabilityBadge =
    item.purchaseMode === 'offline'
      ? { label: 'In-Store Only', className: 'pill-badge pill-badge--gold' }
      : item.purchaseMode === 'both'
        ? { label: 'Online & In-Store', className: 'pill-badge' }
        : { label: 'Online Link', className: 'pill-badge' };

  const statusBadge =
    status === 'fulfilled'
      ? { label: 'Fully Gifted', className: 'pill-badge pill-badge--sage' }
      : status === 'partial'
        ? { label: `${percent}% Funded`, className: 'pill-badge pill-badge--accent' }
        : { label: 'Open for Gifting', className: 'pill-badge' };

  return (
    <article
      className={`wish-card ${status === 'fulfilled' ? 'wish-card--fulfilled' : ''}`}
      aria-labelledby={`wish-title-${item.id}`}
    >
      <div className="wish-card-media">
        <ProductArtwork
          illustration={item.illustration}
          imageUrl={item.imageUrl}
          alt={item.title}
        />
        <div className="wish-card-badges">
          <span className={availabilityBadge.className}>
            {item.purchaseMode === 'offline' ? (
              <Store size={13} aria-hidden="true" />
            ) : (
              <ExternalLink size={13} aria-hidden="true" />
            )}
            {availabilityBadge.label}
          </span>
          <span className={statusBadge.className}>
            {status === 'fulfilled' && <CheckCircle2 size={13} aria-hidden="true" />}
            {statusBadge.label}
          </span>
        </div>
      </div>

      <div className="wish-card-body">
        <div className="wish-card-header">
          <div>
            <span className="wish-category">{item.category}</span>
            <h3 id={`wish-title-${item.id}`} className="wish-title">
              {item.title}
            </h3>
          </div>
          <div className="wish-price-tag">
            <div className="wish-price">{formatMoney(item.price, currency)}</div>
          </div>
        </div>

        <p className="wish-subtitle">{item.subtitle}</p>

        {item.coupleNote && (
          <p className="wish-couple-note">
            “{item.coupleNote}”
          </p>
        )}

        <div className="where-to-buy" aria-label="Where to find this item">
          {hasOnline && item.onlineUrl && (
            <div className="where-row">
              <a
                href={item.onlineUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="where-link"
              >
                <ExternalLink size={14} aria-hidden="true" />
                View product on {item.storeName || getHostnameLabel(item.onlineUrl)}
              </a>
            </div>
          )}

          {hasOffline && item.offlineAddress && (
            <div className="offline-address-block">
              <div className="offline-store-name">
                <MapPin
                  size={13}
                  aria-hidden="true"
                  style={{ display: 'inline', verticalAlign: '-2px', marginInlineEnd: '4px' }}
                />
                {item.storeName || 'Local Store Pickup'}
              </div>
              <div>{item.offlineAddress}</div>
              {item.offlineHours && (
                <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                  <Clock
                    size={12}
                    aria-hidden="true"
                    style={{ display: 'inline', verticalAlign: '-1px', marginInlineEnd: '4px' }}
                  />
                  {item.offlineHours}
                </div>
              )}
              <div className="offline-actions">
                <a
                  href={buildGoogleMapsSearchUrl(item.offlineAddress, item.storeName)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="micro-link"
                >
                  <MapPin size={12} aria-hidden="true" />
                  Open in Maps
                </a>
                <button
                  type="button"
                  className="micro-link"
                  onClick={() => onCopyAddress(item.offlineAddress!)}
                >
                  <Copy size={12} aria-hidden="true" />
                  Copy address
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="funding-block">
          <div className="funding-labels">
            <span>
              <strong>{formatMoney(funded, currency)}</strong> gifted
            </span>
            <span style={{ color: 'var(--ink-muted)' }}>
              {remaining > 0 ? `${formatMoney(remaining, currency)} left` : 'Goal reached'}
            </span>
          </div>
          <div
            className="funding-bar-track"
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${item.title} funding progress: ${percent}%`}
          >
            <div
              className={`funding-bar-fill ${status === 'fulfilled' ? 'funding-bar-fill--done' : ''}`}
              style={{ '--progress': `${percent}%` } as React.CSSProperties}
            />
          </div>

          {item.contributions.length > 0 && (
            <div className="contributors-list" aria-label="Contributors">
              {item.contributions.map((c) => (
                <span key={c.id} className="contributor-chip">
                  <Heart size={11} aria-hidden="true" />
                  {c.guestName} · {c.relationshipGroup} · {METHOD_LABEL[c.giftMethod] || c.giftMethod}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="wish-card-footer">
        {status === 'fulfilled' ? (
          <button type="button" className="btn btn-secondary btn-full" disabled>
            <CheckCircle2 size={16} aria-hidden="true" />
            Fully Covered — Thank You!
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-full"
            onClick={() => onContribute(item)}
          >
            <Gift size={16} aria-hidden="true" />
            {status === 'partial' ? 'Contribute Remaining / Partial' : 'Pick & Contribute to Gift'}
          </button>
        )}
      </div>
    </article>
  );
}
