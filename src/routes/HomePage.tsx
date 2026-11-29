import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronRight, Heart, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Logo } from '@/components/Logo';
import { ProductCard } from '@/components/ProductCard';
import { CustomPrintNotice } from '@/components/CustomPrintNotice';
import { ErrorState, EmptyState } from '@/components/States';
import { apiFetch } from '@/lib/api';
import { RETURN_WINDOW_DAYS } from '@/lib/brand';
import type { Product, User } from '@/lib/types';

interface HomePageProps {
  user?: User | null;
}

export function HomePage({ user = null }: HomePageProps) {
  const catalogRef = useRef<HTMLElement>(null);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    apiFetch('/api/catalog')
      .then((data) => setProducts(data as Product[]))
      .catch(() => setError(true));
  }, []);

  const newestProducts = useMemo(
    () => products ? [...products].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 4) : [],
    [products],
  );

  const scrollToCatalog = () => catalogRef.current?.scrollIntoView({ behavior: 'smooth' });

  return (
    <div className="flex min-h-screen flex-col bg-ink-page">
      <Header user={user} />
      <CustomPrintNotice />

      <main>
        <section className="relative overflow-hidden border-b border-ink-border bg-ink-page">
          <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-navy-200/35 blur-3xl" />
          <div className="absolute -bottom-48 -left-24 h-96 w-96 rounded-full bg-flame-300/30 blur-3xl" />
          <div className="mx-auto grid min-h-[600px] max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-20">
            <div className="relative z-10 max-w-xl animate-[hero-rise_0.7s_ease-out_both]">
              <div className="mb-7 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.24em] text-navy-500">
                <span className="h-px w-8 bg-navy-500" />
                Curated with intention
              </div>
              <h1 className="font-serif text-5xl font-medium leading-[1.08] tracking-tight text-text sm:text-6xl lg:text-7xl">
                Pieces that make the everyday feel <span className="italic text-navy-500">special.</span>
              </h1>
              <p className="mt-6 max-w-lg text-base leading-7 text-text-muted sm:text-lg">
                Thoughtfully chosen essentials for your space, your style, and the little moments worth keeping.
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <button onClick={scrollToCatalog} className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold transition-transform hover:-translate-y-0.5">
                  Shop the collection <ArrowRight className="h-4 w-4" />
                </button>
                <Link to="/products" className="inline-flex items-center justify-center gap-2 rounded-xl border border-navy-300 bg-transparent px-6 py-3.5 text-sm font-semibold text-text transition-colors hover:bg-navy-500 hover:text-white">
                  Explore all products
                </Link>
              </div>
              <div className="mt-12 grid max-w-md grid-cols-3 gap-4 border-t border-ink-border pt-5">
                <Stat label="Made to delight" icon={<Sparkles className="h-4 w-4" />} />
                <Stat label="Packed with care" icon={<Heart className="h-4 w-4" />} />
                <Stat label="Delivered safely" icon={<Truck className="h-4 w-4" />} />
              </div>
            </div>
            <div className="relative mx-auto flex w-full max-w-md items-center justify-center lg:max-w-none">
              <div className="absolute h-[78%] w-[78%] rounded-full border border-navy-200" />
              <div className="absolute h-[62%] w-[62%] rounded-full bg-flame-100" />
              <img src="/brand/Purvika_Creations_Navy_Monogram_Logo.png" alt="Purvika Creations" className="relative z-10 aspect-square w-[70%] rounded-full object-cover shadow-[0_24px_60px_rgba(16,36,71,0.15)]" />
              <div className="absolute -bottom-2 left-0 z-20 rounded-2xl border border-ink-border bg-ink-surface/95 px-5 py-4 shadow-xl backdrop-blur sm:left-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-navy-500">Purvika Creations</p>
                <p className="mt-1 font-serif text-lg text-text">Made for your kind of beautiful.</p>
              </div>
            </div>
          </div>
        </section>

        <section ref={catalogRef} className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8" style={{ scrollMarginTop: '80px' }}>
          <div className="mb-9 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-navy-500">The edit</p>
              <h2 className="mt-2 font-serif text-3xl text-text sm:text-4xl">A little something for you</h2>
              <p className="mt-2 max-w-lg text-sm text-text-muted">Browse our newest finds, selected to bring more character to your everyday.</p>
            </div>
            <Link to="/products" className="hidden items-center gap-1 text-sm font-semibold text-navy-500 transition-colors hover:text-navy-700 sm:inline-flex">View all <ChevronRight className="h-4 w-4" /></Link>
          </div>
          {error ? <ErrorState message="Failed to load products. Please try again." /> : products === null ? (
            <div className="flex min-h-[240px] items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-navy-200 border-t-navy-500" /></div>
          ) : newestProducts.length === 0 ? <EmptyState message="No products are available right now. Please check back soon." /> : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">{newestProducts.map((product) => <ProductCard key={product.id} product={product} />)}</div>
          )}
          <Link to="/products" className="mt-8 inline-flex items-center gap-1 text-sm font-semibold text-navy-500 sm:hidden">View all products <ChevronRight className="h-4 w-4" /></Link>
        </section>

        <section className="border-y border-ink-border bg-ink-surface">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 md:grid-cols-3 lg:px-8">
            <PromiseItem icon={<Sparkles />} title="Picked with purpose" text="A considered collection, chosen for quality, charm, and everyday ease." />
            <PromiseItem icon={<ShieldCheck />} title="Shop with confidence" text={`If something is not right, we offer replacements within ${RETURN_WINDOW_DAYS} days for eligible defects.`} />
            <PromiseItem icon={<Truck />} title="Carefully delivered" text="Every order is prepared with care and sent safely to your doorstep." />
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-20 text-center sm:px-6 lg:px-8">
          <Logo variant="mark" height={54} className="mx-auto" />
          <p className="mt-5 font-serif text-3xl text-text sm:text-4xl">Find something that feels like you.</p>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-text-muted">Your next favourite piece might be closer than you think.</p>
          <Link to="/products" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-navy-500 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-navy-600">Shop Purvika Creations <ArrowRight className="h-4 w-4" /></Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}

function Stat({ icon, label }: { icon: React.ReactNode; label: string }) {
  return <div className="flex flex-col gap-2 text-xs font-medium text-text-muted"><span className="text-navy-500">{icon}</span><span>{label}</span></div>;
}

function PromiseItem({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return <div className="flex gap-4"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy-100 text-navy-500">{icon}</div><div><h3 className="text-sm font-semibold text-text">{title}</h3><p className="mt-1 text-sm leading-6 text-text-muted">{text}</p></div></div>;
}
