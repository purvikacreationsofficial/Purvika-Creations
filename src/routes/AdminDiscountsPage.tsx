import { useCallback, useEffect, useState } from 'react';
import { Percent, Plus, Tag, Trash2, X } from 'lucide-react';
import { AdminLayout } from '@/components/AdminLayout';
import { Button } from '@/components/Button';
import { EmptyState, ErrorState, LoadingSpinner } from '@/components/States';
import { useToasts, ToastContainer } from '@/components/Toast';
import { apiFetch } from '@/lib/api';
import { formatINR } from '@/lib/utils';
import type { DiscountCode, DiscountInput, User } from '@/lib/types';

interface AdminDiscountsPageProps { currentUser: User; }

type FormState = Omit<DiscountInput, 'id' | 'discount_value' | 'minimum_order_paise' | 'max_uses' | 'starts_at' | 'expires_at'> & {
  id?: string;
  discount_value: string;
  minimum_order: string;
  max_uses: string;
  starts_at: string;
  expires_at: string;
};

const blankForm: FormState = {
  code: '', discount_type: 'percentage', discount_value: '', minimum_order: '', max_uses: '', active: true, starts_at: '', expires_at: '',
};

export function AdminDiscountsPage({ currentUser }: AdminDiscountsPageProps) {
  const [discounts, setDiscounts] = useState<DiscountCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(blankForm);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const { toasts, addToast, dismissToast } = useToasts();

  const loadDiscounts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch('/api/admin/discounts') as { discounts: DiscountCode[] };
      setDiscounts(data.discounts ?? []);
    } catch {
      setError('Could not load discount codes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadDiscounts(); }, [loadDiscounts]);

  const closeForm = () => { setShowForm(false); setForm(blankForm); };
  const editDiscount = (discount: DiscountCode) => setForm({
    id: discount.id,
    code: discount.code,
    discount_type: discount.discount_type,
    discount_value: discount.discount_type === 'fixed' ? String(discount.discount_value / 100) : String(discount.discount_value),
    minimum_order: String(discount.minimum_order_paise / 100),
    max_uses: discount.max_uses === null ? '' : String(discount.max_uses),
    active: discount.active,
    starts_at: toLocalInput(discount.starts_at),
    expires_at: toLocalInput(discount.expires_at),
  });

  const saveDiscount = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload: DiscountInput = {
        id: form.id,
        code: form.code.trim().toUpperCase(),
        discount_type: form.discount_type,
        discount_value: Math.round(Number(form.discount_value) * (form.discount_type === 'fixed' ? 100 : 1)),
        minimum_order_paise: Math.round(Number(form.minimum_order || 0) * 100),
        max_uses: form.max_uses.trim() ? Number(form.max_uses) : null,
        active: form.active,
        starts_at: form.starts_at ? new Date(form.starts_at).toISOString() : null,
        expires_at: form.expires_at ? new Date(form.expires_at).toISOString() : null,
      };
      const response = await fetch('/api/admin/mutate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: form.id ? 'UPDATE_DISCOUNT' : 'ADD_DISCOUNT', discount: payload }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? 'Could not save discount');
      addToast(form.id ? 'Discount updated' : 'Discount created');
      closeForm();
      await loadDiscounts();
    } catch (saveError) {
      addToast(saveError instanceof Error ? saveError.message : 'Could not save discount', 'error');
    } finally {
      setSaving(false);
    }
  };

  const deleteDiscount = async (discount: DiscountCode) => {
    if (!window.confirm(`Delete ${discount.code}?`)) return;
    try {
      const response = await fetch('/api/admin/mutate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'DELETE_DISCOUNT', discount: { id: discount.id, code: discount.code, discount_type: discount.discount_type, discount_value: discount.discount_value, minimum_order_paise: discount.minimum_order_paise, max_uses: discount.max_uses, active: discount.active, starts_at: discount.starts_at, expires_at: discount.expires_at } }),
      });
      if (!response.ok) throw new Error('Could not delete discount');
      addToast('Discount deleted');
      await loadDiscounts();
    } catch (deleteError) {
      addToast(deleteError instanceof Error ? deleteError.message : 'Could not delete discount', 'error');
    }
  };

  return (
    <AdminLayout currentUser={currentUser}>
      <div className="mb-6 flex items-center justify-between gap-4">
        <div><h1 className="text-xl font-bold text-text">Discount codes</h1><p className="mt-1 text-sm text-text-muted">Create offers for one order or many orders.</p></div>
        <Button onClick={() => { setForm(blankForm); setShowForm(true); }}><Plus className="h-4 w-4" /> New code</Button>
      </div>
      {loading ? <LoadingSpinner label="Loading discount codes..." /> : error ? <ErrorState message={error}><Button onClick={loadDiscounts}>Try again</Button></ErrorState> : discounts.length === 0 ? <EmptyState message="No discount codes yet. Create your first offer." /> : (
        <div className="grid gap-4 sm:grid-cols-2">
          {discounts.map((discount) => <DiscountCard key={discount.id} discount={discount} onEdit={() => { editDiscount(discount); setShowForm(true); }} onDelete={() => deleteDiscount(discount)} />)}
        </div>
      )}
      {showForm && <DiscountForm form={form} setForm={setForm} saving={saving} onSubmit={saveDiscount} onCancel={closeForm} />}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </AdminLayout>
  );
}

function DiscountCard({ discount, onEdit, onDelete }: { discount: DiscountCode; onEdit: () => void; onDelete: () => void }) {
  const exhausted = discount.max_uses !== null && discount.used_count >= discount.max_uses;
  return <article className="surface-card p-5">
    <div className="flex items-start justify-between gap-3"><div><div className="flex items-center gap-2"><Tag className="h-4 w-4 text-navy-500" /><h2 className="font-semibold tracking-wide text-text">{discount.code}</h2></div><p className="mt-2 text-2xl font-semibold text-navy-500">{discount.discount_type === 'percentage' ? `${discount.discount_value}% off` : `${formatINR(discount.discount_value) } off`}</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${discount.active && !exhausted ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{!discount.active ? 'Inactive' : exhausted ? 'Used up' : 'Active'}</span></div>
    <div className="mt-4 space-y-1 text-sm text-text-muted"><p>Used {discount.used_count}{discount.max_uses === null ? ' times' : ` of ${discount.max_uses}`}</p>{discount.minimum_order_paise > 0 && <p>Minimum order {formatINR(discount.minimum_order_paise)}</p>}{discount.expires_at && <p>Expires {new Date(discount.expires_at).toLocaleDateString()}</p>}</div>
    <div className="mt-5 flex gap-2 border-t border-ink-border pt-4"><Button variant="secondary" onClick={onEdit} className="px-3 py-1.5 text-xs">Edit</Button><Button variant="danger" onClick={onDelete} className="px-3 py-1.5 text-xs"><Trash2 className="h-3.5 w-3.5" />Delete</Button></div>
  </article>;
}

function DiscountForm({ form, setForm, saving, onSubmit, onCancel }: { form: FormState; setForm: React.Dispatch<React.SetStateAction<FormState>>; saving: boolean; onSubmit: (event: React.FormEvent) => void; onCancel: () => void }) {
  const update = (patch: Partial<FormState>) => setForm((current) => ({ ...current, ...patch }));
  return <div className="fixed inset-0 z-50 flex items-center justify-center p-4"><div className="absolute inset-0 bg-black/50" onClick={onCancel} /><form onSubmit={onSubmit} className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-ink-border bg-ink-raised p-6 shadow-xl"><div className="mb-5 flex items-center justify-between"><div><h2 className="text-lg font-bold text-text">{form.id ? 'Edit discount' : 'New discount'}</h2><p className="mt-1 text-sm text-text-muted">Set how often this code can be used.</p></div><button type="button" onClick={onCancel} className="text-text-muted hover:text-text" aria-label="Close"><X className="h-5 w-5" /></button></div>
    <div className="space-y-4"><label className="block text-sm font-medium text-text">Code<input required value={form.code} onChange={(e) => update({ code: e.target.value.toUpperCase() })} placeholder="WELCOME10" className="mt-1 w-full rounded-lg border border-ink-border bg-ink-surface px-3 py-2.5 text-sm text-text" /></label><div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium text-text">Discount type<select value={form.discount_type} onChange={(e) => update({ discount_type: e.target.value as FormState['discount_type'] })} className="mt-1 w-full rounded-lg border border-ink-border bg-ink-surface px-3 py-2.5 text-sm text-text"><option value="percentage">Percentage</option><option value="fixed">Fixed amount</option></select></label><label className="block text-sm font-medium text-text">Value<input required type="number" min="0.01" step="0.01" value={form.discount_value} onChange={(e) => update({ discount_value: e.target.value })} placeholder={form.discount_type === 'percentage' ? '10' : '100'} className="mt-1 w-full rounded-lg border border-ink-border bg-ink-surface px-3 py-2.5 text-sm text-text" /><span className="mt-1 block text-xs text-text-muted">{form.discount_type === 'percentage' ? 'Enter 10 for 10%.' : 'Enter amount in rupees.'}</span></label></div><div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium text-text">Minimum order<input type="number" min="0" step="0.01" value={form.minimum_order} onChange={(e) => update({ minimum_order: e.target.value })} placeholder="0" className="mt-1 w-full rounded-lg border border-ink-border bg-ink-surface px-3 py-2.5 text-sm text-text" /><span className="mt-1 block text-xs text-text-muted">Leave 0 for no minimum.</span></label><label className="block text-sm font-medium text-text">Maximum uses<input type="number" min="1" step="1" value={form.max_uses} onChange={(e) => update({ max_uses: e.target.value })} placeholder="Unlimited" className="mt-1 w-full rounded-lg border border-ink-border bg-ink-surface px-3 py-2.5 text-sm text-text" /><span className="mt-1 block text-xs text-text-muted">Enter 1 for one-time use.</span></label></div><div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium text-text">Starts<input type="datetime-local" value={form.starts_at} onChange={(e) => update({ starts_at: e.target.value })} className="mt-1 w-full rounded-lg border border-ink-border bg-ink-surface px-3 py-2.5 text-sm text-text" /></label><label className="block text-sm font-medium text-text">Expires<input type="datetime-local" value={form.expires_at} onChange={(e) => update({ expires_at: e.target.value })} className="mt-1 w-full rounded-lg border border-ink-border bg-ink-surface px-3 py-2.5 text-sm text-text" /></label></div><label className="flex items-center gap-2 text-sm text-text"><input type="checkbox" checked={form.active} onChange={(e) => update({ active: e.target.checked })} className="h-4 w-4 rounded border-ink-border text-navy-500" /> Code is active</label></div>
    <div className="mt-6 flex justify-end gap-2 border-t border-ink-border pt-4"><Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button><Button type="submit" loading={saving}><Percent className="h-4 w-4" />Save code</Button></div>
  </form></div>;
}

function toLocalInput(value: string | null): string { return value ? new Date(value).toISOString().slice(0, 16) : ''; }
