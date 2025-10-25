import { Connection, PublicKey, Keypair, Transaction, sendAndConfirmTransaction } from '@solana/web3.js';
import { createTransferInstruction, getAssociatedTokenAddress, getAccount, createAssociatedTokenAccountInstruction } from '@solana/spl-token';

const connection = new Connection(
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.devnet.solana.com',
  'confirmed'
);

export async function sendMockUSDC(recipientAddress: string, amount: number) {
  try {
    // Parse private key from env
    const privateKeyArray = JSON.parse(process.env.FAUCET_PRIVATE_KEY || '[]');
    const faucetKeypair = Keypair.fromSecretKey(Uint8Array.from(privateKeyArray));
    
    const mintPublicKey = new PublicKey(process.env.NEXT_PUBLIC_MOCK_USDC_MINT!);
    const recipientPublicKey = new PublicKey(recipientAddress);
    
    // Get token accounts
    const faucetTokenAccount = await getAssociatedTokenAddress(
      mintPublicKey,
      faucetKeypair.publicKey
    );
    
    const recipientTokenAccount = await getAssociatedTokenAddress(
      mintPublicKey,
      recipientPublicKey
    );
    
    // Check if recipient token account exists
    let recipientAccountExists = true;
    try {
      await getAccount(connection, recipientTokenAccount);
    } catch {
      recipientAccountExists = false;
    }
    
    // Amount in smallest units (assuming 6 decimals like USDC)
    const amountInSmallestUnit = amount * 1_000_000;
    
    // Build transaction
    const transaction = new Transaction();
    
    // If account doesn't exist, create it
    if (!recipientAccountExists) {
      transaction.add(
        createAssociatedTokenAccountInstruction(
          faucetKeypair.publicKey,
          recipientTokenAccount,
          recipientPublicKey,
          mintPublicKey
        )
      );
    }
    
    // Add transfer instruction
    transaction.add(
      createTransferInstruction(
        faucetTokenAccount,
        recipientTokenAccount,
        faucetKeypair.publicKey,
        amountInSmallestUnit
      )
    );
    
    // Get recent blockhash
    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('finalized');
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = faucetKeypair.publicKey;
    
    // Sign and send transaction (without confirmation subscription)
    transaction.sign(faucetKeypair);
    const signature = await connection.sendRawTransaction(
      transaction.serialize(),
      {
        skipPreflight: false,
        preflightCommitment: 'confirmed',
      }
    );
    
    // Wait for confirmation using polling instead of websocket
    await connection.confirmTransaction({
      signature,
      blockhash,
      lastValidBlockHeight
    }, 'confirmed');
    
    return {
      success: true,
      signature,
      explorerUrl: `https://explorer.solana.com/tx/${signature}?cluster=devnet`
    };
  } catch (error: any) {
    console.error('Transfer error:', error);
    return {
      success: false,
      error: error.message || 'Transfer failed'
    };
  }
}

export { connection };
