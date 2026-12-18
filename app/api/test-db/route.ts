import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { user } from '@/lib/db/schema';

export async function GET() {
  try {
    const users = await db.select().from(user).limit(1);
    return NextResponse.json({ 
      success: true, 
      userCount: users.length,
      sampleUser: users[0]?.email || 'none'
    });
  } catch (error) {
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
