import { useEffect, useId, useRef, useState } from 'react';
import {
  Download,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  CoupleSettings,
  IllustrationKind,
  ItemCategory,
  PurchaseMode,
  RegistryState,
  WishlistItem,
} from '../types/wishlist';
import { useDialogLightDismiss } from '../utils/dialogHelpers';
import { exportContributionsCsv, exportRegistryJson } from '../utils/storage';
import { formatMoney, getItemFunding, makeId } from '../utils/validation';

interface ManageWishlistDialogProps {
  isOpen: boolean;
  registry: RegistryState;
  onClose: () => void;
  onUpdateRegistry: (next: RegistryState) => Promise<void>;
  onResetDemo: () => Promise<void>;
}

const CATEGORIES: ItemCategory[] = [
  'Music & Hobbies',
  'Tech & Workspace',
  'Kitchen & Appliances',
  'Home & Living',
  'Bedroom & Comfort',
];

const ILLUSTRATIONS: { value: IllustrationKind; label: string }[] = [
  { value: 'generic', label: 'Gift Box (Default)' },
  { value: 'guitar', label: 'Semi-Acoustic Guitar' },
  { value: 'monitor', label: 'Monitor / Tech Screen' },
  { value: 'coffee', label: 'Coffee / Kitchen Appliance' },
  { value: 'washer', label: 'Home Appliance / Washer' },
  { value: 'dining', label: 'Furniture / Dining' },
  { value: 'lamp', label: 'Lighting / Decor' },
];

type TabId = 'items' | 'pledges' | 'settings';

const emptyDraft = (): Omit<WishlistItem, 'id' | 'contributions'> => ({
  title: '',
  subtitle: '',
  category: 'Kitchen & Appliances',
  price: 5000,
  purchaseMode: 'online',
  onlineUrl: '',
  storeName: '',
  offlineAddress: '',
  offlineHours: '',
  imageUrl: '',
  illustration: 'generic',
  coupleNote: '',
});

export function ManageWishlistDialog({
  isOpen,
  registry,
  onClose,
  onUpdateRegistry,
  onResetDemo,
}: ManageWishlistDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState<TabId>('items');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState(emptyDraft());
  const [itemError, setItemError] = useState<string | null>(null);

  const [settingsDraft, setSettingsDraft] = useState<CoupleSettings>(registry.settings);

  useDialogLightDismiss(dialogRef, onClose);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      setSettingsDraft(registry.settings);
      setItemError(null);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen, registry.settings]);

  const startEditItem = (item: WishlistItem) => {
    setEditingId(item.id);
    setDraft({
      title: item.title,
      subtitle: item.subtitle,
      category: item.category,
      price: item.price,
      purchaseMode: item.purchaseMode,
      onlineUrl: item.onlineUrl || '',
      storeName: item.storeName || '',
      offlineAddress: item.offlineAddress || '',
      offlineHours: item.offlineHours || '',
      imageUrl: item.imageUrl || '',
      illustration: item.illustration,
      coupleNote: item.coupleNote,
    });
    setItemError(null);
  };

  const resetForm = () => {
    setEditingId(null);
    setDraft(emptyDraft());
    setItemError(null);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) {
      setItemError('Please provide an item name.');
      return;
    }
    if (!Number.isFinite(draft.price) || draft.price < 100) {
      setItemError('Please enter a valid price (at least 100).');
      return;
    }
    if (
      (draft.purchaseMode === 'online' || draft.purchaseMode === 'both') &&
      !draft.onlineUrl?.trim()
    ) {
      setItemError('Please paste the online product link, or switch availability to In-Store Only.');
      return;
    }
    if (
      (draft.purchaseMode === 'offline' || draft.purchaseMode === 'both') &&
      !draft.offlineAddress?.trim()
    ) {
      setItemError('Please enter the store address for offline pickup.');
      return;
    }

    const cleanedItem: WishlistItem = {
      id: editingId || makeId('item'),
      title: draft.title.trim(),
      subtitle: draft.subtitle.trim() || 'Essential for our new home',
      category: draft.category,
      price: Math.round(draft.price),
      purchaseMode: draft.purchaseMode,
      onlineUrl: draft.onlineUrl?.trim() || undefined,
      storeName: draft.storeName?.trim() || undefined,
      offlineAddress: draft.offlineAddress?.trim() || undefined,
      offlineHours: draft.offlineHours?.trim() || undefined,
      imageUrl: draft.imageUrl?.trim() || undefined,
      illustration: draft.illustration,
      coupleNote: draft.coupleNote.trim(),
      contributions: editingId
        ? registry.items.find((i) => i.id === editingId)?.contributions || []
        : [],
    };

    const nextItems = editingId
      ? registry.items.map((i) => (i.id === editingId ? cleanedItem : i))
      : [cleanedItem, ...registry.items];

    await onUpdateRegistry({ ...registry, items: nextItems });
    resetForm();
  };

  const handleDeleteItem = async (itemId: string) => {
    await onUpdateRegistry({
      ...registry,
      items: registry.items.filter((i) => i.id !== itemId),
    });
    if (editingId === itemId) resetForm();
  };

  const handleRemoveContribution = async (itemId: string, contributionId: string) => {
    await onUpdateRegistry({
      ...registry,
      items: registry.items.map((item) =>
        item.id === itemId
          ? {
              ...item,
              contributions: item.contributions.filter((c) => c.id !== contributionId),
            }
          : item
      ),
    });
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateRegistry({
      ...registry,
      settings: settingsDraft,
    });
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as RegistryState;
      if (parsed && Array.isArray(parsed.items) && parsed.settings) {
        await onUpdateRegistry(parsed);
      }
    } catch {
      setItemError('Could not import file — please select a valid exported wishlist JSON.');
    } finally {
      e.target.value = '';
    }
  };

  const allPledges = registry.items.flatMap((item) =>
    item.contributions.map((c) => ({ itemTitle: item.title, itemId: item.id, pledge: c }))
  );

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      className="dialog-wide"
      aria-labelledby={titleId}
    >
      <div className="dialog-shell">
        <div className="dialog-header">
          <div>
            <h1 id={titleId} className="dialog-title">
              Couple’s Wishlist Studio
            </h1>
            <p className="dialog-subtitle">
              Add online links or offline store addresses, adjust prices, and review guest pledges.
            </p>
          </div>
          <button
            type="button"
            className="dialog-close-btn"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close studio"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="dialog-body">
          <div className="tab-list" role="tablist" aria-label="Wishlist management sections">
            <button
              type="button"
              role="tab"
              className="tab-btn"
              aria-selected={activeTab === 'items'}
              onClick={() => setActiveTab('items')}
            >
              Items ({registry.items.length})
            </button>
            <button
              type="button"
              role="tab"
              className="tab-btn"
              aria-selected={activeTab === 'pledges'}
              onClick={() => setActiveTab('pledges')}
            >
              Guest Pledges ({allPledges.length})
            </button>
            <button
              type="button"
              role="tab"
              className="tab-btn"
              aria-selected={activeTab === 'settings'}
              onClick={() => setActiveTab('settings')}
            >
              Wedding &amp; Payment Info
            </button>
          </div>

          {activeTab === 'items' && (
            <div style={{ display: 'grid', gap: '1.25rem' }}>
              <form
                onSubmit={handleSaveItem}
                style={{
                  display: 'grid',
                  gap: '0.85rem',
                  padding: '1rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{editingId ? 'Edit Wishlist Item' : 'Add a New Wish'}</strong>
                  {editingId && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={resetForm}>
                      Cancel Edit
                    </button>
                  )}
                </div>

                {itemError && <div className="field-error-visible">{itemError}</div>}

                <div className="studio-form-grid">
                  <div className="field">
                    <label htmlFor="item-title">Item Name *</label>
                    <input
                      id="item-title"
                      type="text"
                      className="input"
                      placeholder="e.g., Air Fryer or Sofa Lamp"
                      value={draft.title}
                      onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="item-price">
                      Estimated Price ({registry.settings.currency === 'INR' ? '₹' : '$'}) *
                    </label>
                    <input
                      id="item-price"
                      type="number"
                      min={100}
                      className="input"
                      value={draft.price}
                      onChange={(e) => setDraft((d) => ({ ...d, price: Number(e.target.value) }))}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="item-category">Category</label>
                    <select
                      id="item-category"
                      className="select"
                      value={draft.category}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, category: e.target.value as ItemCategory }))
                      }
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="item-mode">Where is it available?</label>
                    <select
                      id="item-mode"
                      className="select"
                      value={draft.purchaseMode}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, purchaseMode: e.target.value as PurchaseMode }))
                      }
                    >
                      <option value="online">Online Link</option>
                      <option value="offline">Offline / In-Store Only (Address)</option>
                      <option value="both">Both Online &amp; In-Store</option>
                    </select>
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="item-subtitle">Short Description</label>
                  <input
                    id="item-subtitle"
                    type="text"
                    className="input"
                    placeholder="Size, model, color preference, or key feature"
                    value={draft.subtitle}
                    onChange={(e) => setDraft((d) => ({ ...d, subtitle: e.target.value }))}
                  />
                </div>

                <div className="studio-form-grid">
                  <div className="field">
                    <label htmlFor="item-store">Store / Retailer Name</label>
                    <input
                      id="item-store"
                      type="text"
                      className="input"
                      placeholder="e.g., Amazon.in or Local Furniture Mart"
                      value={draft.storeName || ''}
                      onChange={(e) => setDraft((d) => ({ ...d, storeName: e.target.value }))}
                    />
                  </div>

                  {(draft.purchaseMode === 'online' || draft.purchaseMode === 'both') && (
                    <div className="field">
                      <label htmlFor="item-url">Product Link URL *</label>
                      <input
                        id="item-url"
                        type="url"
                        className="input"
                        placeholder="https://amzn.in/d/..."
                        value={draft.onlineUrl || ''}
                        onChange={(e) => setDraft((d) => ({ ...d, onlineUrl: e.target.value }))}
                      />
                    </div>
                  )}
                </div>

                {(draft.purchaseMode === 'offline' || draft.purchaseMode === 'both') && (
                  <div className="studio-form-grid">
                    <div className="field">
                      <label htmlFor="item-address">Offline Store Full Address *</label>
                      <input
                        id="item-address"
                        type="text"
                        className="input"
                        placeholder="Shop No., Street, Landmark, City, PIN"
                        value={draft.offlineAddress || ''}
                        onChange={(e) =>
                          setDraft((d) => ({ ...d, offlineAddress: e.target.value }))
                        }
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="item-hours">Store Timings (Optional)</label>
                      <input
                        id="item-hours"
                        type="text"
                        className="input"
                        placeholder="e.g., 10:30 AM – 9:00 PM"
                        value={draft.offlineHours || ''}
                        onChange={(e) => setDraft((d) => ({ ...d, offlineHours: e.target.value }))}
                      />
                    </div>
                  </div>
                )}

                <div className="studio-form-grid">
                  <div className="field">
                    <label htmlFor="item-illustration">Card Artwork Style</label>
                    <select
                      id="item-illustration"
                      className="select"
                      value={draft.illustration}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          illustration: e.target.value as IllustrationKind,
                        }))
                      }
                    >
                      {ILLUSTRATIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="item-image">Custom Image URL (Optional)</label>
                    <input
                      id="item-image"
                      type="url"
                      className="input"
                      placeholder="https://... (uses crisp illustration if empty)"
                      value={draft.imageUrl || ''}
                      onChange={(e) => setDraft((d) => ({ ...d, imageUrl: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="item-note">Personal Note for Guests</label>
                  <input
                    id="item-note"
                    type="text"
                    className="input"
                    placeholder="Why we're excited to have this in our new house"
                    value={draft.coupleNote}
                    onChange={(e) => setDraft((d) => ({ ...d, coupleNote: e.target.value }))}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-primary btn-sm">
                    <Plus size={15} aria-hidden="true" />
                    {editingId ? 'Save Changes' : 'Add to Wishlist'}
                  </button>
                </div>
              </form>

              <div style={{ display: 'grid', gap: '0.55rem' }}>
                {registry.items.map((item) => {
                  const { funded } = getItemFunding(item);
                  return (
                    <div key={item.id} className="studio-item-row">
                      <div>
                        <strong>{item.title}</strong>
                        <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                          {formatMoney(item.price, registry.settings.currency)} ·{' '}
                          {formatMoney(funded, registry.settings.currency)} gifted ·{' '}
                          {item.purchaseMode === 'offline'
                            ? 'In-Store Only'
                            : item.purchaseMode === 'both'
                              ? 'Online & In-Store'
                              : 'Online Link'}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => startEditItem(item)}
                        >
                          <Pencil size={13} aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleDeleteItem(item.id)}
                          aria-label={`Delete ${item.title}`}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'pledges' && (
            <div style={{ display: 'grid', gap: '0.85rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
                  Private optional contact details are visible only here for the bride &amp; groom.
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => exportContributionsCsv(registry)}
                  disabled={allPledges.length === 0}
                >
                  <Download size={14} aria-hidden="true" />
                  Export Pledges CSV
                </button>
              </div>

              {allPledges.length === 0 ? (
                <div className="callout-box">No guest pledges recorded yet.</div>
              ) : (
                allPledges.map(({ itemTitle, itemId, pledge }) => (
                  <div key={pledge.id} className="studio-item-row">
                    <div style={{ display: 'grid', gap: '0.2rem' }}>
                      <div>
                        <strong>{pledge.guestName}</strong>{' '}
                        <span style={{ color: 'var(--ink-secondary)', fontSize: '0.84rem' }}>
                          ({pledge.relationshipGroup}
                          {pledge.relationshipDetail ? ` — ${pledge.relationshipDetail}` : ''})
                        </span>
                      </div>
                      <div style={{ fontSize: '0.84rem' }}>
                        <strong>{formatMoney(pledge.amount, registry.settings.currency)}</strong> ({pledge.coverageType}) via{' '}
                        <strong>{pledge.giftMethod}</strong> for <em>{itemTitle}</em>
                      </div>
                      {pledge.contactOptional && (
                        <div style={{ fontSize: '0.8rem', color: 'var(--accent-sage)' }}>
                          Contact: {pledge.contactOptional}
                        </div>
                      )}
                      {pledge.message && (
                        <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                          Note: “{pledge.message}”
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleRemoveContribution(itemId, pledge.id)}
                      aria-label={`Remove pledge by ${pledge.guestName}`}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'settings' && (
            <form onSubmit={handleSaveSettings} style={{ display: 'grid', gap: '0.9rem' }}>
              <div className="studio-form-grid">
                <div className="field">
                  <label htmlFor="couple-title">Registry Title</label>
                  <input
                    id="couple-title"
                    type="text"
                    className="input"
                    value={settingsDraft.coupleTitle}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, coupleTitle: e.target.value }))
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor="wedding-date">Wedding Date</label>
                  <input
                    id="wedding-date"
                    type="date"
                    className="input"
                    value={settingsDraft.weddingDate}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, weddingDate: e.target.value }))
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor="home-city">New Home Label / City</label>
                  <input
                    id="home-city"
                    type="text"
                    className="input"
                    value={settingsDraft.newHomeCity}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, newHomeCity: e.target.value }))
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor="currency-select">Display Currency</label>
                  <select
                    id="currency-select"
                    className="select"
                    value={settingsDraft.currency}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({
                        ...s,
                        currency: e.target.value as CoupleSettings['currency'],
                      }))
                    }
                  >
                    <option value="INR">Indian Rupee (₹ INR)</option>
                    <option value="USD">US Dollar ($ USD)</option>
                  </select>
                </div>
              </div>

              <div className="field">
                <label htmlFor="welcome-msg">Welcome Message</label>
                <textarea
                  id="welcome-msg"
                  className="textarea"
                  value={settingsDraft.welcomeMessage}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, welcomeMessage: e.target.value }))
                  }
                />
              </div>

              <div className="field">
                <label htmlFor="cash-note">Cash / UPI Instructions Shown to Guests</label>
                <textarea
                  id="cash-note"
                  className="textarea"
                  value={settingsDraft.cashOrUpiNote}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, cashOrUpiNote: e.target.value }))
                  }
                />
              </div>

              <div className="field">
                <label htmlFor="giftcard-note">Gift Card Instructions Shown to Guests</label>
                <textarea
                  id="giftcard-note"
                  className="textarea"
                  value={settingsDraft.giftCardNote}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, giftCardNote: e.target.value }))
                  }
                />
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => exportRegistryJson(registry)}
                  >
                    <Download size={14} aria-hidden="true" />
                    Backup JSON
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={14} aria-hidden="true" />
                    Restore JSON
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    className="visually-hidden"
                    onChange={handleImportJson}
                  />
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={onResetDemo}
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    Reset Defaults
                  </button>
                </div>

                <button type="submit" className="btn btn-primary btn-sm">
                  Save Settings
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="dialog-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => dialogRef.current?.close()}
          >
            Done
          </button>
        </div>
      </div>
    </dialog>
  );
}
