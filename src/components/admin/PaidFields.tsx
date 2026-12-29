import { Field, Input, Select, Tick } from '@/components/ui';
import { Notice } from '@/components/site/form';
import { PAYMENT_METHODS } from '@/lib/paymentMethod';

/** How someone booked in by hand paid, and whether they're here. */
export interface PaidForm { paymentMethod: string; paidAmount: string; checkedIn: boolean }

/** Cash, and checked in (Gil): most people are added at the door. */
export const BLANK_PAID: PaidForm = { paymentMethod: 'CASH', paidAmount: '', checkedIn: true };

/** Its boxes, the same on "Add a new booking" and "Add a new member". `then` ends the note about cards. */
export default function PaidFields({ form, set, then }: { form: PaidForm; set: (patch: Partial<PaidForm>) => void; then: string }) {
  return (
    <>
      <div className="grid gap-x-4 sm:grid-cols-[1.4fr_1fr]">
        <Field label="Payment status">
          <Select value={form.paymentMethod} onChange={(e) => set({ paymentMethod: e.target.value })}>
            {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </Select>
        </Field>
        <Field label="Paid ($)">
          <Input type="number" step="0.01" min="0" value={form.paidAmount} onChange={(e) => set({ paidAmount: e.target.value })} />
        </Field>
      </div>
      {form.paymentMethod === 'CARD' && (
        <div className="mb-4">
          <Notice>Card details aren&apos;t taken on this screen. Charge the card separately (e.g. in Stripe), then {then}.</Notice>
        </div>
      )}
      <Tick checked={form.checkedIn} onChange={(e) => set({ checkedIn: e.target.checked })} label="Checked in" hint="Untick if you're booking them in ahead of the event." className="mb-4" />
    </>
  );
}
