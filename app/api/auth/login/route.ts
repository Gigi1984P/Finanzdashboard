import { NextRequest, NextResponse } from 'next/server';
import { login } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    const result = await login(email, password);
    if (!result) return NextResponse.json({ error: 'E-Mail oder Passwort falsch' }, { status: 401 });
    return NextResponse.json({ success: true, token: result.token, user: result.user });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
