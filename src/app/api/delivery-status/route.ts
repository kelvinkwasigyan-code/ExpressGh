import { NextResponse } from 'next/server';

export async function GET() {
  const checkedAt = new Date().toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Accra',
  });

  return NextResponse.json({
    network: 'YELLO',
    status: 'fast',
    headline: 'Deliveries are blazing fast! Your order should arrive within minutes.',
    detail: 'Yello Direct portal is operating at peak speed.',
    checkedAt,
  });
}
