'use client';

import { useState } from 'react';
import { linkClass } from '@/components/site/button';
import { Field, SelectInput } from '@/components/site/form';
import type { City } from '@/components/site/useMemberEvents';

/** "Show events in other cities": the choice of city, once it's asked for. */
export default function OtherCities({ cities, cityId, homeCityId, onChange }: {
  cities: City[]; cityId: string; homeCityId: string | null; onChange: (cityId: string) => void;
}) {
  const [choosing, setChoosing] = useState(false);
  if (!choosing) {
    return <button type="button" onClick={() => setChoosing(true)} className={`${linkClass} min-h-[44px] self-start text-base leading-[1.3]`}>Show events in other cities</button>;
  }
  return (
    <Field label="Show events in" className="w-full max-w-[320px]">
      <SelectInput autoFocus value={cityId} onChange={(e) => onChange(e.target.value)}>
        <option value="">All locations</option>
        {cities.map((c) => <option key={c.id} value={c.id}>{c.name}{c.id === homeCityId ? ' (your city)' : ''}</option>)}
      </SelectInput>
    </Field>
  );
}
