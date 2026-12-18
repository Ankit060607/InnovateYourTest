import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Icon, PageHeader, Stat, Table, Msg, useMsg, Loading, inr, dt } from '../ui.jsx';

const TABS = [['pay', 'Pay now'], ['ledger', 'Ledger'], ['receipt', 'Receipts'], ['invoice', 'Invoices'], ['structure', 'Fee structure']];

export default function Fees() {
  const [view, setView] = useState('pay'), [list, setList] = useState(null), [m, msg] = useMsg();
  const load = () => api('/erp/fees/ledger').then(setList).catch(msg.err);
  useEffect(() => { load(); }, []);
  if (!list) return <Loading />;

  async function pay(inv) {
    msg.clear();
    try {
      const o = await api(`/erp/fees/${inv._id}/order`, 'POST');
      if (!window.Razorpay) return msg.err('Payment window could not load. Check your internet and try again.');
      new window.Razorpay({ key: o.keyId, amount: o.amount, currency: 'INR', name: o.name, description: inv.title, order_id: o.orderId,
        handler: async (r) => { try { await api('/erp/fees/verify', 'POST', { orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature }); msg.ok('Payment received. Thank you.'); load(); } catch (e) { msg.err(e); } } }).open();
    } catch (e) { msg.err(e); }
  }
  const unpaid = list.filter((i) => i.status !== 'paid'), due = unpaid.reduce((t, i) => t + (i.payable ?? i.amount), 0), paid = list.filter((i) => i.status === 'paid').reduce((t, i) => t + (i.paidAmount ?? i.amount), 0);
  const late = (i) => i.status !== 'paid' && new Date(i.dueDate) < new Date();
  const badge = (i) => <span key={i._id} className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${i.status === 'paid' ? 'bg-mint/15 text-mint' : late(i) ? 'bg-rose2/15 text-rose2' : 'bg-amber-100 text-amber-800'}`}>{i.status === 'paid' ? 'Paid' : late(i) ? 'Overdue' : 'Pending'}</span>;
  let bal = 0;
  const ledger = list.flatMap((i) => [[dt(i.dueDate), i.title, i.amount, 0], ...(i.status === 'paid' && i.paidAmount > i.amount ? [[dt(i.paidAt), `Late fee for ${i.title}`, i.paidAmount - i.amount, 0]] : []), ...(i.status === 'paid' ? [[dt(i.paidAt), `Payment ${i.paymentId || ''}`, 0, i.paidAmount ?? i.amount]] : [])]).map(([d, p, dr, cr]) => { bal += dr - cr; return [d, p, dr ? inr(dr) : '', cr ? inr(cr) : '', inr(bal)]; });
  const T = {
    pay: [['Fee', 'Amount', 'Late fee', 'To pay', 'Due date', 'Status', ''], unpaid.map((i) => [i.title, inr(i.amount), i.late ? <b key="l" className="text-rose2">+{inr(i.late)}</b> : '–', <b key="t">{inr(i.payable ?? i.amount)}</b>, dt(i.dueDate), badge(i), <button key={i._id} className="btn !py-1.5" onClick={() => pay(i)}>Pay now</button>]), 'Nothing is due. All fees are paid.'],
    ledger: [['Date', 'Particulars', 'Debit', 'Credit', 'Balance'], ledger, 'No ledger entries yet.'],
    receipt: [['Receipt for', 'Amount', 'Paid on', 'Payment ID'], list.filter((i) => i.status === 'paid').map((i) => [i.title, inr(i.paidAmount ?? i.amount), dt(i.paidAt), i.paymentId]), 'No payments yet.'],
    invoice: [['Invoice', 'Amount', 'Due date', 'Status'], list.map((i) => [i.title, inr(i.amount), dt(i.dueDate), badge(i)]), 'No invoices yet.'],
    structure: [['Fee', 'Amount', 'Due date'], list.map((i) => [i.title, inr(i.amount), dt(i.dueDate)]), 'No fee structure assigned yet.'],
  }[view];
  return (
    <div className="space-y-5">
      <PageHeader title="Fees" sub="Pay online with UPI, cards or net banking, and keep your receipts."><button className="btn-ghost" onClick={() => window.print()}><Icon name="print" className="h-4 w-4" />Print</button></PageHeader>
      <div className="grid gap-3 sm:grid-cols-3"><Stat label="Outstanding" value={inr(due)} tone={due ? 'rose' : 'mint'} /><Stat label="Paid so far" value={inr(paid)} tone="mint" /><Stat label="Overdue items" value={list.filter(late).length} /></div>
      <div className="no-print flex flex-wrap gap-1 rounded-xl bg-slate-200/70 p-1 sm:w-fit" role="tablist">{TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={view === k} onClick={() => setView(k)} className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold ${view === k ? 'bg-white shadow-sm' : 'text-slate-600'}`}>{l}</button>)}</div>
      <Msg m={m} />
      <Table head={T[0]} rows={T[1]} empty={T[2]} />
    </div>
  );
}
