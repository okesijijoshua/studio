"use client";

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useCart } from '@/hooks/use-cart';
import { useCurrency } from '@/hooks/use-currency';
import { useToast } from '@/hooks/use-toast';
import { getProductPricing } from '@/lib/pricing';
import { perfumeOilProducts } from '@/lib/data';
import type { Product } from '@/lib/types';

type Audience = NonNullable<Product['perfumeOilAudience']>;

const audienceSections: { audience: Audience; title: string; description: string }[] = [
  { audience: 'Him', title: 'Perfume Oils for Him', description: 'Bold and memorable oil blends, made for him.' },
  { audience: 'Her', title: 'Perfume Oils for Her', description: 'Beautiful, expressive oil blends, made for her.' },
  { audience: 'Unisex', title: 'Unisex Perfume Oils', description: 'Distinctive oils chosen for anyone who loves the scent.' },
];

function groupByScent(products: Product[]) {
  const groups = new Map<string, Product[]>();
  for (const product of products) {
    const scentName = product.name.replace(/ Perfume Oil \(\d+ml\)$/, '');
    groups.set(scentName, [...(groups.get(scentName) ?? []), product]);
  }
  return [...groups.entries()];
}

function OilCard({ scentName, variants }: { scentName: string; variants: Product[] }) {
  const [selectedId, setSelectedId] = useState(variants[0]?.id);
  const selectedProduct = variants.find((product) => product.id === selectedId) ?? variants[0];
  const { formatPrice } = useCurrency();
  const { addToCart } = useCart();
  const { toast } = useToast();
  const { discount, salePrice, formerPrice } = getProductPricing(selectedProduct);

  return (
    <Card className="flex h-full flex-col border-[#e9dfc9] bg-white/90 shadow-sm">
      <CardHeader className="pb-3">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-800">Dékémi Scents</p>
        <CardTitle className="font-headline text-xl">{scentName}</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 space-y-4">
        <div aria-label={`Choose a size for ${scentName}`} className="flex flex-wrap gap-2">
          {variants.map((variant) => {
            const size = variant.details?.size ?? '';
            const isSelected = variant.id === selectedProduct.id;
            return (
              <Button
                key={variant.id}
                type="button"
                size="sm"
                variant={isSelected ? 'default' : 'outline'}
                aria-pressed={isSelected}
                onClick={() => setSelectedId(variant.id)}
              >
                {size}
              </Button>
            );
          })}
        </div>
        <div aria-live="polite" className="flex min-h-8 flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-lg font-semibold">{formatPrice(salePrice)}</span>
          {formerPrice !== null && <span className="text-sm text-muted-foreground line-through">{formatPrice(formerPrice)}</span>}
          {discount > 0 && <span className="text-xs font-semibold text-amber-800">{discount}% OFF</span>}
        </div>
      </CardContent>
      <CardFooter>
        <Button
          className="w-full"
          type="button"
          onClick={() => {
            addToCart(selectedProduct);
            toast({ title: 'Added to cart', description: `${scentName} (${selectedProduct.details?.size}) has been added to your cart.` });
          }}
        >
          Add {selectedProduct.details?.size} to Cart
        </Button>
      </CardFooter>
    </Card>
  );
}

export function PerfumeOilCatalog() {
  const groups = useMemo(() => {
    const byAudience = new Map<Audience, Product[]>();
    for (const product of perfumeOilProducts) {
      const audience = product.perfumeOilAudience;
      if (!audience) continue;
      byAudience.set(audience, [...(byAudience.get(audience) ?? []), product]);
    }
    return byAudience;
  }, []);

  return (
    <main className="min-h-screen bg-[#fffdf8]">
      <section className="border-b border-[#eadfc8] bg-[#FBF7EA] px-4 py-14 text-center md:py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-800">The oil collection</p>
        <h1 className="mt-3 font-headline text-4xl font-bold md:text-5xl">Perfume Oils</h1>
        <p className="mx-auto mt-4 max-w-xl text-muted-foreground">Choose a scent, then tap a size to see its price.</p>
        <nav aria-label="Perfume oil collections" className="mx-auto mt-8 flex max-w-xl flex-col justify-center gap-3 sm:flex-row">
          <a className="rounded-md border border-amber-900/20 bg-white px-5 py-3 text-sm font-semibold uppercase tracking-wide transition hover:bg-amber-50" href="#him">Perfume Oils for Him</a>
          <a className="rounded-md border border-amber-900/20 bg-white px-5 py-3 text-sm font-semibold uppercase tracking-wide transition hover:bg-amber-50" href="#her">Perfume Oils for Her</a>
        </nav>
      </section>

      {audienceSections.map(({ audience, title, description }) => (
        <section key={audience} id={audience.toLowerCase()} className="container mx-auto scroll-mt-24 px-4 py-12 md:py-16">
          <div className="mb-7">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-800">{audience === 'Unisex' ? 'For everyone' : 'Shop by scent'}</p>
            <h2 className="mt-2 font-headline text-3xl font-bold md:text-4xl">{title}</h2>
            <p className="mt-2 text-muted-foreground">{description}</p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {groupByScent(groups.get(audience) ?? []).map(([scentName, variants]) => (
              <OilCard key={scentName} scentName={scentName} variants={variants} />
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
