import { NextRequest, NextResponse } from 'next/server';
import { sendMockUSDC } from '@/lib/solana';
import { checkRateLimit, recordClaim } from '@/lib/rateLimit';

export async function POST(request: NextRequest) {
  try {
    const { walletAddress } = await request.json();
    
    if (!walletAddress) {
      return NextResponse.json(
        { error: 'Wallet address is required' },
        { status: 400 }
      );
    }
    
    // Get IP address
    const ipAddress = request.headers.get('x-forwarded-for') || 
                      request.headers.get('x-real-ip') || 
                      'unknown';
    
    // Check rate limit
    const rateLimitResult = await checkRateLimit(walletAddress, ipAddress);
    
    if (!rateLimitResult.allowed) {
      const hours = Math.floor(rateLimitResult.timeLeft! / 3600);
      const minutes = Math.floor((rateLimitResult.timeLeft! % 3600) / 60);
      
      return NextResponse.json(
        { 
          error: rateLimitResult.reason === 'wallet' 
            ? `This wallet has already claimed. Please wait ${hours}h ${minutes}m.`
            : `Too many claims from this IP. Please wait ${hours}h ${minutes}m.`,
          timeLeft: rateLimitResult.timeLeft
        },
        { status: 429 }
      );
    }
    
    // Send tokens
    const faucetAmount = parseInt(process.env.FAUCET_AMOUNT || '100');
    const result = await sendMockUSDC(walletAddress, faucetAmount);
    
    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 500 }
      );
    }
    
    // Record the claim
    await recordClaim(walletAddress, ipAddress);
    
    return NextResponse.json({
      success: true,
      signature: result.signature,
      explorerUrl: result.explorerUrl,
      amount: faucetAmount
    });
    
  } catch (error: any) {
    console.error('Claim error:', error);
    return NextResponse.json(
      { error: 'Failed to process claim' },
      { status: 500 }
    );
  }
}
