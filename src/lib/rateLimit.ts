import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

const RATE_LIMIT_HOURS = parseInt(process.env.RATE_LIMIT_HOURS || '24');
const RATE_LIMIT_SECONDS = RATE_LIMIT_HOURS * 60 * 60;

export async function checkRateLimit(walletAddress: string, ipAddress: string) {
  const walletKey = `faucet:wallet:${walletAddress}`;
  const ipKey = `faucet:ip:${ipAddress}`;
  
  // Check wallet rate limit
  const walletLastClaim = await redis.get(walletKey);
  if (walletLastClaim) {
    const timeLeft = await redis.ttl(walletKey);
    return {
      allowed: false,
      reason: 'wallet',
      timeLeft: timeLeft > 0 ? timeLeft : 0
    };
  }
  
  // Check IP rate limit (allow 3 claims per IP)
  const ipClaimCount = await redis.get(ipKey);
  if (ipClaimCount && parseInt(ipClaimCount as string) >= 3) {
    const timeLeft = await redis.ttl(ipKey);
    return {
      allowed: false,
      reason: 'ip',
      timeLeft: timeLeft > 0 ? timeLeft : 0
    };
  }
  
  return { allowed: true };
}

export async function recordClaim(walletAddress: string, ipAddress: string) {
  const walletKey = `faucet:wallet:${walletAddress}`;
  const ipKey = `faucet:ip:${ipAddress}`;
  
  // Set wallet claim with expiry
  await redis.set(walletKey, Date.now().toString(), { ex: RATE_LIMIT_SECONDS });
  
  // Increment IP claim count
  const currentCount = await redis.get(ipKey);
  const newCount = currentCount ? parseInt(currentCount as string) + 1 : 1;
  await redis.set(ipKey, newCount.toString(), { ex: RATE_LIMIT_SECONDS });
}
