import { useEffect, useId, useRef, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  MapPin,
  ShoppingBag,
  X,
} from 'lucide-react';
import type {
  Contribution,
  CoupleSettings,
  CoverageType,
  GiftMethod,
  RelationshipGroup,
  WishlistItem,
} from '../types/wishlist';
import { useDialogLightDismiss } from '../utils/dialogHelpers';
import {
  buildGoogleMapsSearchUrl,
  formatMoney,
  getItemFunding,
  makeId,
  validateGuestName,
  validateOptionalContact,
} from '../utils/validation';

interface ContributionDialogProps {
  item: WishlistItem | null;
  settings: CoupleSettings;
  onClose: () => void;
  onSubmitContribution: (itemId: string, contribution: Contribution) => Promise<void>;
}

const RELATIONSHIP_OPTIONS: RelationshipGroup[] = [
  "Bride's Family",
  "Groom's Family",
  "Bride's Friend",
  "Groom's Friend",
  'Colleague',
  'Family Friend / Neighbor',
  'Other',
];

export function ContributionDialog({
  item,
  settings,
  onClose,
  onSubmitContribution,
}: ContributionDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  const [coverageType, setCoverageType] = useState<CoverageType>('full');
  const [giftMethod, setGiftMethod] = useState<GiftMethod>('gift-card');
  const [partialAmount, setPartialAmount] = useState<string>('');
  const [guestName, setGuestName] = useState('');
  const [relationshipGroup, setRelationshipGroup] = useState<RelationshipGroup | ''>('');
  const [relationshipDetail, setRelationshipDetail] = useState('');
  const [contactOptional, setContactOptional] = useState('');
  const [message, setMessage] = useState('');

  // Track interaction per field so errors never appear prematurely on open
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<Contribution | null>(null);

  useDialogLightDismiss(dialogRef, onClose);

  const itemId = item?.id ?? null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (itemId && item) {
      const { remaining } = getItemFunding(item);
      setCoverageType('full');
      setGiftMethod(item.purchaseMode === 'offline' ? 'cash' : 'gift-card');
      const suggestedHalf = Math.max(500, Math.round(remaining / 2 / 100) * 100);
      setPartialAmount(String(Math.min(remaining, suggestedHalf)));
      setGuestName('');
      setRelationshipGroup('');
      setRelationshipDetail('');
      setContactOptional('');
      setMessage('');
      setTouched({});
      setSubmitAttempted(false);
      setIsSubmitting(false);
      setSubmittedRecord(null);

      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (!itemId && dialog.open) {
      dialog.close();
    }
    // Intentionally keyed on itemId so submitting a pledge does not reset submittedRecord.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemId]);

  if (!item) {
    return <dialog ref={dialogRef} aria-labelledby={titleId} />;
  }

  const { remaining } = getItemFunding(item);
  const currency = settings.currency;

  const numericPartial = Number(partialAmount);
  const amountToGift = coverageType === 'full' ? remaining : numericPartial;

  // Validation checks
  const nameError = validateGuestName(guestName);
  const relationshipError = !relationshipGroup
    ? 'Please select how you are related to the bride or groom.'
    : null;
  const amountError =
    coverageType === 'partial'
      ? !Number.isFinite(numericPartial) || numericPartial < 100
        ? `Please enter at least ${formatMoney(100, currency)} for a partial contribution.`
        : numericPartial > remaining
          ? `Amount cannot exceed the remaining ${formatMoney(remaining, currency)}.`
          : null
      : null;
  const contactError = validateOptionalContact(contactOptional);

  const showError = (field: string, err: string | null) =>
    Boolean((touched[field] || submitAttempted) && err);

  const quickPresets = Array.from(
    new Set(
      [
        Math.round((remaining * 0.25) / 100) * 100,
        Math.round((remaining * 0.5) / 100) * 100,
        1000,
        2500,
        5000,
      ].filter((val) => val >= 100 && val < remaining)
    )
  ).sort((a, b) => a - b);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitAttempted(true);

    if (nameError || relationshipError || amountError || contactError || remaining <= 0) {
      const formEl = e.currentTarget as HTMLFormElement;
      const firstInvalid = formEl.querySelector<HTMLElement>('[aria-invalid="true"]');
      firstInvalid?.focus();
      return;
    }

    setIsSubmitting(true);
    const contribution: Contribution = {
      id: makeId('pledge'),
      guestName: guestName.trim(),
      relationshipGroup: relationshipGroup as RelationshipGroup,
      relationshipDetail: relationshipDetail.trim() || undefined,
      coverageType:
        coverageType === 'full' || amountToGift >= remaining ? 'full' : 'partial',
      giftMethod,
      amount: Math.round(amountToGift),
      contactOptional: contactOptional.trim() || undefined,
      message: message.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    try {
      await onSubmitContribution(item.id, contribution);
      setSubmittedRecord(contribution);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
    >
      <div className="dialog-shell">
        <div className="dialog-header">
          <div>
            <h1 id={titleId} className="dialog-title">
              {submittedRecord ? 'Thank You for Your Gift!' : `Contribute to ${item.title}`}
            </h1>
            <p className="dialog-subtitle">
              Target {formatMoney(item.price, currency)} · Remaining{' '}
              <strong>{formatMoney(remaining, currency)}</strong>
            </p>
          </div>
          <button
            type="button"
            className="dialog-close-btn"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close dialog"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {submittedRecord ? (
          <>
            <div className="dialog-body">
              <div
                className="callout-box"
                style={{
                  background: 'var(--bg-sage-soft)',
                  borderColor: 'rgba(44, 94, 79, 0.25)',
                  color: 'var(--ink-primary)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700 }}>
                  <CheckCircle2 size={20} color="var(--accent-sage)" aria-hidden="true" />
                  Recorded for {submittedRecord.guestName} ({submittedRecord.relationshipGroup})
                </div>
                <div>
                  You chose to cover{' '}
                  <strong>
                    {submittedRecord.coverageType === 'full' ? 'the full remaining gift' : 'a partial portion'}
                  </strong>{' '}
                  of <strong>{formatMoney(submittedRecord.amount, currency)}</strong> via{' '}
                  <strong>
                    {submittedRecord.giftMethod === 'cash'
                      ? 'Cash'
                      : submittedRecord.giftMethod === 'gift-card'
                        ? 'Gift Card'
                        : 'Direct Purchase'}
                  </strong>
                  .
                </div>
              </div>

              {submittedRecord.giftMethod === 'gift-card' && (
                <div className="callout-box">
                  <strong>Next step for Gift Card:</strong>
                  <span>{settings.giftCardNote}</span>
                  {item.onlineUrl && (
                    <a
                      href={item.onlineUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="where-link"
                    >
                      <ExternalLink size={14} aria-hidden="true" />
                      Open linked store ({item.storeName || 'Product Link'})
                    </a>
                  )}
                </div>
              )}

              {submittedRecord.giftMethod === 'cash' && (
                <div className="callout-box">
                  <strong>Next step for Cash Gift:</strong>
                  <span>{settings.cashOrUpiNote}</span>
                </div>
              )}

              {submittedRecord.giftMethod === 'direct-purchase' && (
                <div className="callout-box">
                  <strong>Where to buy this item:</strong>
                  {item.onlineUrl && (
                    <a
                      href={item.onlineUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="where-link"
                    >
                      <ExternalLink size={14} aria-hidden="true" />
                      Buy online at {item.storeName || item.onlineUrl}
                    </a>
                  )}
                  {item.offlineAddress && (
                    <div>
                      <div>
                        <strong>{item.storeName}:</strong> {item.offlineAddress}
                      </div>
                      <a
                        href={buildGoogleMapsSearchUrl(item.offlineAddress, item.storeName)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="where-link"
                        style={{ marginBlockStart: '0.35rem' }}
                      >
                        <MapPin size={14} aria-hidden="true" />
                        Open store location in Google Maps
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="dialog-footer">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => dialogRef.current?.close()}
              >
                Back to Wishlist
              </button>
            </div>
          </>
        ) : (
          <form className="dialog-form" onSubmit={handleSubmit} noValidate>
            <div className="dialog-body">
              {/* Step 1: Full vs Partial */}
              <div className="field">
                <span className="field-legend">
                  1. How much would you like to cover? <span className="required-mark">*</span>
                </span>
                <div className="choice-grid" role="group" aria-label="Coverage amount option">
                  <button
                    type="button"
                    className="choice-card"
                    aria-pressed={coverageType === 'full'}
                    onClick={() => setCoverageType('full')}
                  >
                    <span className="choice-card-title">Cover Full Remaining</span>
                    <span className="choice-card-desc">
                      {formatMoney(remaining, currency)} (completes this item)
                    </span>
                  </button>

                  <button
                    type="button"
                    className="choice-card"
                    aria-pressed={coverageType === 'partial'}
                    onClick={() => setCoverageType('partial')}
                  >
                    <span className="choice-card-title">Partial Contribution</span>
                    <span className="choice-card-desc">
                      Chip in any comfortable amount towards it
                    </span>
                  </button>
                </div>
              </div>

              {coverageType === 'partial' && (
                <div className="field">
                  <label htmlFor="partial-amount">
                    Contribution Amount ({currency === 'INR' ? '₹' : '$'}){' '}
                    <span className="required-mark">*</span>
                  </label>
                  <span id="partial-hint" className="hint">
                    Choose a quick amount or enter between {formatMoney(100, currency)} and{' '}
                    {formatMoney(remaining, currency)}.
                  </span>
                  {quickPresets.length > 0 && (
                    <div className="preset-row" style={{ marginBlockEnd: '0.35rem' }}>
                      {quickPresets.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          className="preset-pill"
                          aria-pressed={Number(partialAmount) === preset}
                          onClick={() => {
                            setPartialAmount(String(preset));
                            setTouched((t) => ({ ...t, partialAmount: true }));
                          }}
                        >
                          {formatMoney(preset, currency)}
                        </button>
                      ))}
                    </div>
                  )}
                  <input
                    id="partial-amount"
                    type="number"
                    inputMode="numeric"
                    min={100}
                    max={remaining}
                    step={50}
                    required
                    className={`input ${showError('partialAmount', amountError) ? 'user-invalid-fallback' : ''}`}
                    value={partialAmount}
                    aria-invalid={showError('partialAmount', amountError)}
                    aria-describedby={
                      showError('partialAmount', amountError)
                        ? 'partial-hint partial-error'
                        : 'partial-hint'
                    }
                    onChange={(e) => setPartialAmount(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, partialAmount: true }))}
                  />
                  {showError('partialAmount', amountError) && (
                    <div id="partial-error" className="field-error-visible">
                      {amountError}
                    </div>
                  )}
                </div>
              )}

              {/* Step 2: Gift Method */}
              <div className="field">
                <span className="field-legend">
                  2. How will you give it? <span className="required-mark">*</span>
                </span>
                <div className="choice-grid" role="group" aria-label="Gift payment or purchase method">
                  <button
                    type="button"
                    className="choice-card"
                    aria-pressed={giftMethod === 'gift-card'}
                    onClick={() => setGiftMethod('gift-card')}
                  >
                    <span className="choice-card-title">
                      <CreditCard size={15} aria-hidden="true" />
                      Gift Card
                    </span>
                    <span className="choice-card-desc">
                      So we can buy from the pasted store link
                    </span>
                  </button>

                  <button
                    type="button"
                    className="choice-card"
                    aria-pressed={giftMethod === 'cash'}
                    onClick={() => setGiftMethod('cash')}
                  >
                    <span className="choice-card-title">
                      <Banknote size={15} aria-hidden="true" />
                      Cash
                    </span>
                    <span className="choice-card-desc">
                      Gift envelope in person or UPI transfer
                    </span>
                  </button>

                  <button
                    type="button"
                    className="choice-card"
                    aria-pressed={giftMethod === 'direct-purchase'}
                    onClick={() => setGiftMethod('direct-purchase')}
                  >
                    <span className="choice-card-title">
                      <ShoppingBag size={15} aria-hidden="true" />
                      Buy Directly
                    </span>
                    <span className="choice-card-desc">
                      Order from link or pick up at store address
                    </span>
                  </button>
                </div>

                <div className="callout-box" style={{ marginBlockStart: '0.45rem' }}>
                  {giftMethod === 'gift-card' && <span>{settings.giftCardNote}</span>}
                  {giftMethod === 'cash' && <span>{settings.cashOrUpiNote}</span>}
                  {giftMethod === 'direct-purchase' && (
                    <span>
                      {item.onlineUrl && (
                        <span>
                          Online link:{' '}
                          <a
                            href={item.onlineUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="where-link"
                          >
                            {item.storeName || item.onlineUrl}
                          </a>
                          .{' '}
                        </span>
                      )}
                      {item.offlineAddress && (
                        <span>
                          In-store address: <strong>{item.storeName}</strong>, {item.offlineAddress}.
                        </span>
                      )}
                    </span>
                  )}
                </div>
              </div>

              {/* Step 3: Guest Details */}
              <div className="field">
                <label htmlFor="guest-name">
                  Your Full Name <span className="required-mark">*</span>
                </label>
                <span id="guest-name-hint" className="hint">
                  Required so the bride &amp; groom know who to thank (no login needed).
                </span>
                <input
                  id="guest-name"
                  type="text"
                  required
                  autofocus
                  autoComplete="name"
                  placeholder="e.g., Ananya Sharma"
                  className={`input ${showError('guestName', nameError) ? 'user-invalid-fallback' : ''}`}
                  value={guestName}
                  aria-invalid={showError('guestName', nameError)}
                  aria-describedby={
                    showError('guestName', nameError)
                      ? 'guest-name-hint guest-name-error'
                      : 'guest-name-hint'
                  }
                  onChange={(e) => setGuestName(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, guestName: true }))}
                />
                {showError('guestName', nameError) && (
                  <div id="guest-name-error" className="field-error-visible">
                    {nameError}
                  </div>
                )}
              </div>

              <div className="field">
                <label htmlFor="guest-relationship">
                  How are you related to the bride / groom? <span className="required-mark">*</span>
                </label>
                <span id="relationship-hint" className="hint">
                  Pick the closest connection and optionally add a note like “Cousin” or “College friend”.
                </span>
                <select
                  id="guest-relationship"
                  required
                  className={`select ${showError('relationshipGroup', relationshipError) ? 'user-invalid-fallback' : ''}`}
                  value={relationshipGroup}
                  aria-invalid={showError('relationshipGroup', relationshipError)}
                  aria-describedby={
                    showError('relationshipGroup', relationshipError)
                      ? 'relationship-hint relationship-error'
                      : 'relationship-hint'
                  }
                  onChange={(e) => {
                    setRelationshipGroup(e.target.value as RelationshipGroup);
                    setTouched((t) => ({ ...t, relationshipGroup: true }));
                  }}
                  onBlur={() => setTouched((t) => ({ ...t, relationshipGroup: true }))}
                >
                  <option value="">Select relationship…</option>
                  {RELATIONSHIP_OPTIONS.map((rel) => (
                    <option key={rel} value={rel}>
                      {rel}
                    </option>
                  ))}
                </select>
                {showError('relationshipGroup', relationshipError) && (
                  <div id="relationship-error" className="field-error-visible">
                    {relationshipError}
                  </div>
                )}

                <input
                  type="text"
                  aria-label="Specific relationship detail (optional)"
                  placeholder="Optional detail (e.g., Groom's cousin, Bride's teammate)"
                  className="input"
                  style={{ marginBlockStart: '0.35rem' }}
                  value={relationshipDetail}
                  onChange={(e) => setRelationshipDetail(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="guest-contact">
                  Contact Details <span className="optional-tag">(Optional — private to couple)</span>
                </label>
                <span id="contact-hint" className="hint">
                  Phone/WhatsApp or email if you’d like us to coordinate delivery or thank you personally. Never shown publicly.
                </span>
                <input
                  id="guest-contact"
                  type="text"
                  autoComplete="tel"
                  placeholder="Optional phone or email"
                  className={`input ${showError('contactOptional', contactError) ? 'user-invalid-fallback' : ''}`}
                  value={contactOptional}
                  aria-invalid={showError('contactOptional', contactError)}
                  aria-describedby={
                    showError('contactOptional', contactError)
                      ? 'contact-hint contact-error'
                      : 'contact-hint'
                  }
                  onChange={(e) => setContactOptional(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, contactOptional: true }))}
                />
                {showError('contactOptional', contactError) && (
                  <div id="contact-error" className="field-error-visible">
                    {contactError}
                  </div>
                )}
              </div>

              <div className="field">
                <label htmlFor="guest-message">
                  Personal Blessing or Note <span className="optional-tag">(Optional)</span>
                </label>
                <textarea
                  id="guest-message"
                  className="textarea"
                  placeholder="Write a warm note for our new home..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>
            </div>

            <div className="dialog-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => dialogRef.current?.close()}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? 'Saving Pledge…'
                  : `Confirm ${formatMoney(Number.isFinite(amountToGift) ? amountToGift : 0, currency)} Pledge`}
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
