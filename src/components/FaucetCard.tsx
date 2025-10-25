'use client';

import { useWallet } from '@solana/wallet-adapter-react';
import dynamic from 'next/dynamic';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';

const WalletMultiButtonDynamic = dynamic(
  () => import('@solana/wallet-adapter-react-ui').then((mod) => mod.WalletMultiButton),
  { ssr: false }
);

export default function FaucetCard() {
  const { publicKey, connected } = useWallet();
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [lastClaimTime, setLastClaimTime] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (publicKey) {
      const stored = localStorage.getItem(`lastClaim:${publicKey.toString()}`);
      if (stored) {
        setLastClaimTime(parseInt(stored));
      }
    }
  }, [publicKey]);

  useEffect(() => {
    if (lastClaimTime) {
      const interval = setInterval(() => {
        const now = Date.now();
        const elapsed = now - lastClaimTime;
        const cooldownPeriod = 24 * 60 * 60 * 1000;
        const remaining = Math.max(0, cooldownPeriod - elapsed);
        
        setCooldown(remaining);
        
        if (remaining === 0) {
          clearInterval(interval);
        }
      }, 1000);
      
      return () => clearInterval(interval);
    }
  }, [lastClaimTime]);

  const formatTime = (ms: number) => {
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((ms % (1000 * 60)) / 1000);
    return `${hours}h ${minutes}m ${seconds}s`;
  };

  const handleClaim = async () => {
    if (!publicKey || !connected) {
      toast.error('Please connect your wallet first');
      return;
    }

    setLoading(true);
    
    try {
      const response = await fetch('/api/claim', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          walletAddress: publicKey.toString(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Claim failed');
      }

      const now = Date.now();
      setLastClaimTime(now);
      localStorage.setItem(`lastClaim:${publicKey.toString()}`, now.toString());

      toast.success(
        <div>
          <p className="font-bold">🎉 Success!</p>
          <p className="text-sm mt-1">Received {data.amount} Mock USDC</p>
          <a 
            href={data.explorerUrl} 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-blue-400 text-xs underline mt-2 inline-block hover:text-blue-300"
          >
            View on Solana Explorer →
          </a>
        </div>,
        { duration: 8000 }
      );
      
    } catch (error: any) {
      toast.error(error.message || 'Failed to claim tokens');
    } finally {
      setLoading(false);
    }
  };

  if (!mounted) {
    return null;
  }

  return (
    <div className="w-full max-w-lg mx-auto">
      {/* Gradient Background Card */}
      <div className="relative bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 border border-neutral-700 rounded-2xl p-8 shadow-2xl overflow-hidden">
        {/* Animated gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-purple-500/5 to-pink-500/5 opacity-50"></div>
        
        <div className="relative z-10">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="relative inline-block">
              <div className="text-6xl mb-4 animate-bounce">💧</div>
              <div className="absolute -inset-2 bg-blue-500/20 blur-xl rounded-full"></div>
            </div>
            <h1 className="text-4xl font-bold text-white mb-3 bg-clip-text text-transparent bg-gradient-to-r from-white to-neutral-300">
              Mock USDC Faucet
            </h1>
            <p className="text-neutral-400 text-base">
              Claim <span className="text-white font-semibold">100 Mock USDC</span> for testing on Solana Devnet
            </p>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <div className="bg-neutral-800/50 backdrop-blur-sm border border-neutral-700 rounded-lg p-3 text-center">
              <p className="text-neutral-500 text-xs mb-1">Amount Per Claim</p>
              <p className="text-white text-xl font-bold">100 USDC</p>
            </div>
            <div className="bg-neutral-800/50 backdrop-blur-sm border border-neutral-700 rounded-lg p-3 text-center">
              <p className="text-neutral-500 text-xs mb-1">Cooldown Period</p>
              <p className="text-white text-xl font-bold">24 Hours</p>
            </div>
          </div>

          {/* Wallet Connection */}
          <div className="mb-6">
            <WalletMultiButtonDynamic className="!w-full !bg-gradient-to-r !from-blue-600 !to-blue-500 hover:!from-blue-500 hover:!to-blue-400 !text-white !rounded-xl !font-bold !py-4 !transition-all !duration-200 !shadow-lg hover:!shadow-blue-500/50" />
          </div>

          {/* Claim Section */}
          {connected && (
            <div className="space-y-4">
              {cooldown > 0 ? (
                <div className="bg-gradient-to-br from-orange-500/10 to-red-500/10 border border-orange-500/30 rounded-xl p-6 text-center backdrop-blur-sm">
                  <div className="text-3xl mb-3"></div>
                  <p className="text-orange-300 text-sm font-semibold mb-2">Next claim available in</p>
                  <p className="text-3xl font-bold text-white font-mono tracking-wider">
                    {formatTime(cooldown)}
                  </p>
                  <p className="text-neutral-400 text-xs mt-3">Come back later to claim more tokens</p>
                </div>
              ) : (
                <button
                  onClick={handleClaim}
                  disabled={loading}
                  className="group relative w-full overflow-hidden bg-gradient-to-br from-blue-600 via-purple-600 to-blue-600 hover:from-blue-500 hover:via-purple-500 hover:to-blue-500 text-white font-black py-7 px-8 rounded-2xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed shadow-2xl hover:shadow-blue-500/70 transform hover:scale-[1.03] active:scale-95 border-2 border-blue-300/30"
                >
                  {/* Animated shine effect */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000"></div>
                  
                  {/* Pulsing background */}
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-400/0 via-white/20 to-blue-400/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                  
                  <div className="relative z-10">
                    {loading ? (
                      <div className="flex flex-col items-center gap-3">
                        <svg className="animate-spin h-8 w-8 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span className="text-lg font-bold">Processing Transaction...</span>
                        <span className="text-xs text-blue-100">Please wait, this may take a few seconds</span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-3">
                        <span className="text-4xl"></span>
                        <span className="text-xl font-black tracking-tight">CLAIM 100 MOCK USDC</span>
                        <span className="text-4xl group-hover:translate-x-2 transition-transform duration-300"></span>
                      </div>
                    )}
                  </div>
                </button>
              )}

              {/* Info Box */}
              <div className="bg-neutral-800/30 backdrop-blur-sm border border-neutral-700/50 rounded-xl p-5">
                <div className="flex items-start gap-3">
                  <div className="text-2xl">ℹ</div>
                  <div className="flex-1">
                    <p className="text-white font-semibold mb-2 text-sm">Important Information</p>
                    <ul className="space-y-2 text-neutral-400 text-sm">
                      <li className="flex items-start gap-2">
                        <span className="text-green-400 mt-0.5">✓</span>
                        <span>Free devnet tokens (no real value)</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-green-400 mt-0.5">✓</span>
                        <span>One claim per wallet every 24 hours</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-green-400 mt-0.5">✓</span>
                        <span>Token account created automatically</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {!connected && (
            <div className="text-center py-8 bg-neutral-800/20 backdrop-blur-sm rounded-xl border border-dashed border-neutral-700">
              <div className="text-4xl mb-3"></div>
              <p className="text-neutral-400 text-base">
                Connect your Solana wallet to get started
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="text-center mt-6 text-neutral-500 text-sm">
        <p>Powered by Solana Devnet • For testing purposes only</p>
      </div>
    </div>
  );
}
