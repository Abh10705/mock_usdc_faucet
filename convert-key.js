const bs58 = require('bs58').default || require('bs58');

// Paste your base58 private key here
const base58Key = '4PwaRiGEQSsBmQwGTNcrvjgezGDZUFtVHgeP8141bQvtPwcBJNrpUvFYV2US7APH97sKxZUMeTqjMN3WTgFxW197';

try {
  // Convert to byte array
  const byteArray = Array.from(bs58.decode(base58Key));
  
  console.log('\n✅ Success! Copy this array to your .env.local:\n');
  console.log(JSON.stringify(byteArray));
  console.log('\n');
} catch (error) {
  console.error('❌ Error:', error.message);
  console.log('\nMake sure you replaced PASTE_YOUR_PRIVATE_KEY_HERE with your actual key!');
}
