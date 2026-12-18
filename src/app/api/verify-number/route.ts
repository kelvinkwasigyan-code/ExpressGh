import { NextResponse } from 'next/server';
import {
  detectNetworkFromPhone,
  isValidGhanaPhone,
  normalizeGhanaPhone,
} from '@/lib/store';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const raw = String(body?.phone || '').trim();
    if (!raw) {
      return NextResponse.json(
        { error: 'Please enter an MTN phone number.' },
        { status: 400 }
      );
    }

    const normalized = normalizeGhanaPhone(raw);
    if (!isValidGhanaPhone(normalized)) {
      return NextResponse.json({
        eligible: false,
        normalized,
        network: null,
        headline: 'Invalid Ghana number',
        message: 'Enter a valid 10-digit Ghana mobile number (e.g. 0241234567).',
        tip: 'Check the digits and try again.',
      });
    }

    const detected = detectNetworkFromPhone(normalized);
    if (detected !== 'YELLO') {
      return NextResponse.json({
        eligible: false,
        normalized,
        network: detected,
        headline: detected ? `Non-MTN prefix (${detected})` : 'Unrecognized prefix',
        message: detected
          ? `${normalized} appears to be a ${detected} number. MTN Up2U delivers only to MTN lines.`
          : `Prefix ${normalized.slice(0, 3)} is not a standard MTN prefix.`,
        tip: 'Standard MTN prefixes are 024, 054, 055, 059, and 053.',
      });
    }

    return NextResponse.json({
      eligible: true,
      normalized,
      network: 'YELLO',
      headline: 'Ready to deliver',
      message: `${normalized} is confirmed for MTN Up2U delivery.`,
      tip: 'First-time line? Buy a 1GB bundle first. After that, buy any amount and it delivers instantly.',
    });
  } catch {
    return NextResponse.json(
      { error: 'Could not complete the check. Please try again.' },
      { status: 500 }
    );
  }
}
