"use client";

import { Button } from '@/components/ui/button';

export const PRICE_BANDS = [
  { label: 'Below ₦50,000', min: 0, max: 50_000 },
  { label: '₦50,001 - ₦100,000', min: 50_001, max: 100_000 },
  { label: '₦100,001 - ₦200,000', min: 100_001, max: 200_000 },
  { label: '₦200,001 - ₦500,000', min: 200_001, max: 500_000 },
  { label: '₦500,001 - ₦1,000,000', min: 500_001, max: 1_000_000 },
  { label: '₦1,000,000+', min: 1_000_001, max: Infinity },
] as const;

type PriceBandLabel = (typeof PRICE_BANDS)[number]['label'];

export function PriceBandOptions({
  value,
  onChange,
}: {
  value: PriceBandLabel | null;
  onChange: (value: PriceBandLabel | null) => void;
}) {
  return (
    <div className="mt-2 space-y-2">
      <Button
        type="button"
        variant={value === null ? 'secondary' : 'ghost'}
        className="w-full justify-start"
        onClick={() => onChange(null)}
      >
        All Prices
      </Button>
      {PRICE_BANDS.map(band => (
        <Button
          key={band.label}
          type="button"
          variant={value === band.label ? 'secondary' : 'ghost'}
          className="w-full justify-start"
          onClick={() => onChange(band.label)}
        >
          {band.label}
        </Button>
      ))}
    </div>
  );
}
