import { NextRequest, NextResponse } from 'next/server';
import { requestPasswordReset, parseAuth0Error } from '@/lib/auth/auth0';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json(
        { error: 'invalid_request', message: 'Email is required.' },
        { status: 400 },
      );
    }

    await requestPasswordReset(email);

    return NextResponse.json({
      success: true,
      message: "We've sent a password reset link, check your email.",
    });
  } catch (error) {
    const parsed = parseAuth0Error(error);
    return NextResponse.json({ error: parsed.code, message: parsed.message }, { status: 500 });
  }
}
