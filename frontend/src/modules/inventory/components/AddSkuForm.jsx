import React, { useEffect, useId, useRef, useState } from 'react';
import { ChevronUp, Plus, RotateCcw, Save, TriangleAlert } from 'lucide-react';
import { createSku } from '../api.js';

const styles = `
  .add-sku { container: add-sku / inline-size; min-width: 0; margin-bottom: 18px; overflow-wrap: anywhere; }
  .add-sku .card-header { margin: 0; flex-wrap: wrap; }
  .add-sku .body { display: grid; grid-template-rows: 0fr; visibility: hidden; }
  .add-sku .body.open { grid-template-rows: 1fr; visibility: visible; }
  .add-sku .body form { min-height: 0; overflow: hidden; }
  @media (prefers-reduced-motion: no-preference) {
    .add-sku .body { transition: grid-template-rows .22s ease, visibility .22s; }
  }
  .add-sku fieldset { min-width: 0; border: 0; margin: 18px 0 0; padding: 0 3px; }
  .add-sku legend { width: 100%; font-weight: 600; font-size: 14px; padding: 0 0 8px;
    border-bottom: 1px solid var(--border); margin-bottom: 14px; }
  .add-sku .fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 18px; }
  .add-sku .field { min-width: 0; font-size: 13px; color: var(--text-secondary); }
  .add-sku .field label { display: flex; align-items: center; justify-content: space-between;
    gap: 8px; font-weight: 500; margin-bottom: 6px; }
  .add-sku .field small { color: var(--text-muted); font-weight: 400; }
  .add-sku :is(.input, .select) { width: 100%; height: 38px; }
  .add-sku [aria-invalid=true] { border-color: var(--danger); }
  .add-sku .invalid { color: #b91c1c; margin: 5px 0 0; font-size: 12px; }
  .add-sku .preview, .add-sku .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
  .add-sku .preview { margin-top: 18px; background: var(--bg-page); border-radius: var(--radius-sm);
    font-size: 13px; padding: 14px; gap: 12px 24px; color: var(--text-secondary); }
  .add-sku .preview strong { color: var(--text-primary); font-variant-numeric: tabular-nums; }
  .add-sku .warning { color: #92400e; display: flex; align-items: center; gap: 6px; }
  .add-sku .warning svg { flex-shrink: 0; }
  .add-sku .actions { justify-content: flex-end; padding: 16px 3px 3px; }
  .add-sku .notice { font-size: 13px; border-radius: var(--radius-sm); padding: 10px 12px; margin: 12px 0 0; }
  .add-sku .success { color: #065f46; background: var(--success-bg); }
  .add-sku .caution { color: #92400e; background: var(--warning-bg); }
  .add-sku .btn:disabled { cursor: wait; opacity: .65; }
  .add-sku button:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
  @container add-sku (max-width: 540px) {
    .add-sku .fields { grid-template-columns: minmax(0, 1fr); }
    .add-sku .actions .btn { flex: 1 1 auto; justify-content: center; }
  }
`;

const initial = {
  id: '', name: '', category: '', zoneId: '', bin: '', abcClass: 'B',
  onHand: '0', reserved: '0', unitCost: '10', reorderPoint: '25', dailyDemand: ''
};
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const numericFields = ['onHand', 'reserved', 'unitCost', 'reorderPoint', 'dailyDemand'];

function validate(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = 'Enter a product name.';
  if (!form.category.trim()) errors.category = 'Enter a category.';
  if (!['A', 'B', 'C'].includes(form.abcClass)) errors.abcClass = 'Select class A, B or C.';

  for (const key of numericFields) {
    const text = form[key].trim();
    if (!text && key === 'dailyDemand') continue;
    const value = Number(text);
    if (!/^-?(?:\d+\.?\d*|\.\d+)$/.test(text) || !Number.isFinite(value)) {
      errors[key] = 'Enter a valid number.';
    } else if (value < 0) {
      errors[key] = 'Enter zero or a positive number.';
    }
  }
  const stock = Number(form.onHand);
  if (!errors.reorderPoint && Number(form.reorderPoint) < 1) errors.reorderPoint = 'Enter at least 1 unit.';
  if (!errors.onHand && !errors.reserved && Number(form.reserved) > stock) {
    errors.reserved = 'Reserved quantity cannot exceed initial stock.';
  }
  if (!errors.dailyDemand && !Number.isFinite(Number(form.dailyDemand) * 30)) {
    errors.dailyDemand = 'Daily demand is too large.';
  }
  if (!errors.unitCost && !errors.onHand && !Number.isFinite(stock * Number(form.unitCost))) {
    errors.unitCost = 'Inventory value is too large.';
  }
  return errors;
}

function payloadFor(form) {
  const payload = {
    name: form.name.trim(), category: form.category.trim(), abcClass: form.abcClass,
    onHand: Number(form.onHand), reserved: Number(form.reserved),
    unitCost: Number(form.unitCost), reorderPoint: Number(form.reorderPoint)
  };
  for (const key of ['id', 'zoneId', 'bin']) {
    if (form[key].trim()) payload[key] = form[key].trim();
  }
  if (form.dailyDemand.trim()) payload.velocity30d = Number(form.dailyDemand) * 30;
  return payload;
}

export default function AddSkuForm({ onSkuCreated, zones = [] }) {
  const prefix = useId();
  const formRef = useRef(null);
  const toggle = useRef(null);
  const submitting = useRef(false);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(initial);
  const [touched, setTouched] = useState({});
  const [serverErrors, setServerErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);
  const [focus, setFocus] = useState('');
  const errors = { ...validate(form), ...serverErrors };
  const dirty = Object.keys(initial).some(key => initial[key] !== form[key]);

  useEffect(() => {
    if (!focus || saving) return;
    const target = focus === 'toggle' ? toggle.current : formRef.current?.elements.namedItem(focus);
    target?.focus();
    setFocus('');
  }, [focus, saving]);

  function reset() {
    setForm(initial);
    setTouched({});
    setServerErrors({});
    setNotice(null);
  }

  function cancel() {
    if (submitting.current || (dirty && !window.confirm('Discard unsaved SKU changes?'))) return;
    reset();
    setOpen(false);
    setFocus('toggle');
  }

  function change(event) {
    const { name, value } = event.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (serverErrors[name]) setServerErrors({});
    setNotice(null);
  }

  async function submit(event) {
    event.preventDefault();
    if (submitting.current || !open) return;
    const invalid = Object.keys(initial).find(key => errors[key]);
    if (invalid) {
      setTouched(Object.fromEntries(Object.keys(initial).map(key => [key, true])));
      setFocus(invalid);
      return;
    }

    submitting.current = true;
    setSaving(true);
    setNotice(null);
    try {
      const sku = await createSku(payloadFor(form));
      reset();
      setOpen(false);
      setFocus('toggle');
      const message = `SKU ${sku.id} created successfully.`;
      setNotice({ tone: 'success', message });
      try {
        const result = await onSkuCreated?.(sku);
        if (Array.isArray(result) && result.some(entry => entry?.status === 'rejected')) {
          throw new Error('Partial refresh');
        }
      } catch {
        setNotice({ tone: 'caution', message: message + ' Dashboard refresh failed. Refresh inventory to see the latest data.' });
      }
    } catch (error) {
      const message = error?.message || 'Unable to create the SKU. Please try again.';
      const key = /SKU code already exists/i.test(message) ? 'id' : /zoneId/i.test(message) ? 'zoneId' : null;
      if (key) {
        setServerErrors({ [key]: message });
        setFocus(key);
      }
      setNotice({ tone: 'error', message });
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  function field(key, label, placeholder, required = false) {
    const id = prefix + '-' + key;
    const error = (touched[key] || serverErrors[key]) ? errors[key] : null;
    const numeric = numericFields.includes(key);
    const props = {
      id, name: key, value: form[key], required, onChange: change,
      onBlur: () => setTouched(prev => ({ ...prev, [key]: true })),
      'aria-invalid': Boolean(error), 'aria-describedby': error ? id + '-error' : undefined
    };
    return (
      <div className="field">
        <label htmlFor={id}>
          <span>{label}{required && ' *'}</span>
          {!numeric && key !== 'abcClass' && <small aria-hidden="true">{form[key].length} characters</small>}
        </label>
        {key === 'abcClass' ? (
          <select {...props} className="select">
            <option value="A">Class A</option>
            <option value="B">Class B</option>
            <option value="C">Class C</option>
          </select>
        ) : (
          <input {...props} className="input" inputMode={numeric ? 'decimal' : 'text'}
            placeholder={placeholder} list={key === 'zoneId' ? prefix + '-zones' : undefined} />
        )}
        {error && <p className="invalid" id={id + '-error'}>{error}</p>}
      </div>
    );
  }

  const stock = Number(form.onHand);
  const available = errors.onHand || errors.reserved ? null : stock - Number(form.reserved);
  const value = errors.onHand || errors.unitCost ? null : Math.round(stock * Number(form.unitCost));
  const reorder = !errors.onHand && !errors.reorderPoint && stock <= Number(form.reorderPoint);

  return (
    <section className="card add-sku" aria-label="SKU creation">
      <style>{styles}</style>
      <header className="card-header">
        <div>
          <h3 className="card-title">Product registration</h3>
          <p className="card-sub">Add a SKU and set its opening stock and reorder level.</p>
        </div>
        <button type="button" ref={toggle} className="btn btn-primary" disabled={saving}
          aria-expanded={open} aria-controls={prefix} onClick={() => {
            if (open) return cancel();
            setOpen(true);
            setNotice(null);
            setFocus('id');
          }}>
          {open ? <ChevronUp size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
          {open ? 'Collapse form' : saving ? 'Refreshing…' : 'Add New SKU'}
        </button>
      </header>
      {notice && (
        <p role={notice.tone === 'success' ? 'status' : 'alert'}
          className={'notice ' + (notice.tone === 'error' ? 'error-banner' : notice.tone)}>
          {notice.message}
        </p>
      )}
      <div id={prefix} className={open ? 'body open' : 'body'}>
        <form ref={formRef} noValidate onSubmit={submit} aria-busy={saving}>
          <fieldset disabled={!open || saving}>
            <legend>Product details</legend>
            <div className="fields">
              {field('id', 'SKU code', 'Auto-generated if blank')}
              {field('name', 'Product name', '', true)}
              {field('category', 'Category', '', true)}
              {field('zoneId', 'Warehouse zone', 'Default: Z-C')}
              {field('bin', 'Bin location', 'Default bin for zone')}
              {field('abcClass', 'ABC classification', '', true)}
            </div>
            <datalist id={prefix + '-zones'}>
              {Array.isArray(zones) && zones.map(zone => {
                const id = typeof zone === 'string' ? zone : zone?.id;
                return id ? <option key={id} value={id}>{zone.name}</option> : null;
              })}
            </datalist>
          </fieldset>
          <fieldset disabled={!open || saving}>
            <legend>Opening inventory</legend>
            <div className="fields">
              {field('onHand', 'Initial stock quantity', '', true)}
              {field('reserved', 'Reserved quantity', '', true)}
              {field('unitCost', 'Unit cost (USD)', '', true)}
              {field('reorderPoint', 'Reorder level', '', true)}
              {field('dailyDemand', 'Average daily demand', 'Optional, units per day')}
            </div>
          </fieldset>
          <div className="preview" aria-live="polite">
            <span>Available stock: <strong>{available === null ? '—' : available.toLocaleString()}</strong></span>
            <span>Inventory value: <strong>{value === null ? '—' : money.format(value)}</strong></span>
            {reorder && <span className="warning"><TriangleAlert size={15} aria-hidden="true" />
              Initial stock is at or below the reorder level.</span>}
          </div>
          <div className="actions">
            <button type="button" className="btn" disabled={!open || saving} onClick={cancel}>Cancel</button>
            <button type="button" className="btn" disabled={!open || saving}
              onClick={() => { reset(); setFocus('id'); }}><RotateCcw size={14} aria-hidden="true" /> Reset</button>
            <button type="submit" className="btn btn-primary" disabled={!open || saving}>
              <Save size={14} aria-hidden="true" /> {saving ? 'Saving…' : 'Save SKU'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
