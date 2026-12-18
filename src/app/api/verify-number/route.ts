import { NextResponse } from 'next/server';
import {
  detectNetworkFromPhone,
  isValidGhanaPhone,
  normalizeGhanaPhone,
} from '@/lib/store';
import { bsVerifyNumber, isBundleServerConfigured } from '@/lib/bundle-server';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const raw = String(body?.phone || '').trim();
    if (!raw) {
      return NextResponse.json(
        { error: 'Please enter a phone number to verify.' },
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
        tip: 'Check the digits and remove any extra characters.',
      });
    }

    const detected = detectNetworkFromPhone(normalized);
    if (!detected) {
      return NextResponse.json({
        eligible: false,
        normalized,
        network: null,
        headline: 'Unrecognized prefix',
        message: `Prefix ${normalized.slice(0, 3)} is not a standard MTN, Telecel, or AirtelTigo prefix.`,
        tip: 'Standard prefixes: MTN (024, 054, 055, 059, 053), Telecel (020, 050), AirtelTigo (027, 057, 026, 056).',
      });
    }

    const networkName =
      detected === 'YELLO' ? 'MTN' : detected === 'TELECEL' ? 'Telecel' : 'AirtelTigo';

    if (isBundleServerConfigured()) {
      try {
        const live = await bsVerifyNumber(normalized, networkName);
        if (live.ok && live.data) {
          const payload = live.data?.data ?? live.data;
          if (payload?.eligible === false || payload?.valid === false) {
            return NextResponse.json({
              eligible: false,
              normalized,
              network: networkName,
              headline: String(payload.headline || `Ineligible (${networkName})`),
              message: String(
                payload.message ||
                  `${normalized} cannot receive ${networkName} bundle right now.`
              ),
              tip: String(
                payload.tip ||
                  'Try another active number or verify SIM registration.'
              ),
              verifiedBy: 'bundle-server',
            });
          }

          return NextResponse.json({
            eligible: true,
            normalized,
            network: networkName,
            headline: String(payload?.headline || `Ready to deliver (${networkName})`),
            message: String(
              payload?.message ||
                `${normalized} is verified on ${networkName} and ready for automated delivery.`
            ),
            tip: String(
              payload?.tip ||
                (detected === 'YELLO'
                  ? 'First-time MTN line? Starting with 1GB ensures instant activation.'
                  : `${networkName} bundles deliver automatically 24/7.`)
            ),
            verifiedBy: 'bundle-server',
          });
        }
      } catch (err) {
        console.error('Bundle Server verify warning:', err);
      }
    }

    return NextResponse.json({
      eligible: true,
      normalized,
      network: networkName,
      headline: `Ready to deliver (${networkName})`,
      message: `${normalized} is a valid ${networkName} Ghana line and is ready for automated delivery.`,
      tip:
        detected === 'YELLO'
          ? 'First-time MTN line? Starting with 1GB ensures instant activation.'
          : `${networkName} bundles deliver automatically 24/7.`,
    });
  } catch {
    return NextResponse.json(
      { error: 'Could not complete the check. Please try again.' },
      { status: 500 }
    );
  }
}