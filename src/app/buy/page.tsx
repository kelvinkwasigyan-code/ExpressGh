import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function BuyRedirectPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolved = await searchParams;
  const qs = new URLSearchParams();
  for (const [key, val] of Object.entries(resolved || {})) {
    if (typeof val === 'string') {
      qs.set(key, val);
    } else if (Array.isArray(val)) {
      for (const item of val) qs.append(key, item);
    }
  }
  const suffix = qs.toString();
  redirect(suffix ? `/store?${suffix}` : '/store');
}
