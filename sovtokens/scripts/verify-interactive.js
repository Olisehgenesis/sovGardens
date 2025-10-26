#!/usr/bin/env node

const { execSync } = require('child_process');
const path = require('path');

console.log("🚀 Sov Token Launcher - Contract Verification Script");
console.log("=" .repeat(60));

// Check if we're in the right directory
const packageJsonPath = path.join(process.cwd(), 'package.json');
try {
  const packageJson = require(packageJsonPath);
  if (!packageJson.name || !packageJson.name.includes('sov')) {
    throw new Error('Not in Sov Token Launcher directory');
  }
} catch (error) {
  console.error("❌ Error: Please run this script from the Sov Token Launcher root directory");
  process.exit(1);
}

// Check if .env file exists
const fs = require('fs');
if (!fs.existsSync('.env')) {
  console.log("⚠️  Warning: .env file not found");
  console.log("   Make sure to set your PRIVATE_KEY in .env for deployment");
}

console.log("\n📋 Available verification options:");
console.log("1. Verify on Celo Mainnet (using Etherscan API V2)");
console.log("2. Verify on Celo Testnet");
console.log("3. Exit");

const readline = require('readline');
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.question('\n🔢 Select an option (1-3): ', (answer) => {
  switch(answer.trim()) {
    case '1':
      console.log("\n🌐 Verifying contracts on Celo Mainnet...");
      console.log("🔑 Using Etherscan API V2 with key: N6E9QDVAU69TSTXJMC1HNYIDQN4BRTM66Z");
      try {
        execSync('npx hardhat run scripts/verify-contracts-v2.js --network celoMainnet', { 
          stdio: 'inherit',
          cwd: process.cwd()
        });
      } catch (error) {
        console.error("❌ Verification failed:", error.message);
        process.exit(1);
      }
      break;
      
    case '2':
      console.log("\n🧪 Verifying contracts on Celo Testnet...");
      try {
        execSync('npx hardhat run scripts/verify-contracts-v2.js --network celoTestnet', { 
          stdio: 'inherit',
          cwd: process.cwd()
        });
      } catch (error) {
        console.error("❌ Verification failed:", error.message);
        process.exit(1);
      }
      break;
      
    case '3':
      console.log("👋 Goodbye!");
      break;
      
    default:
      console.log("❌ Invalid option. Please select 1, 2, or 3.");
      break;
  }
  
  rl.close();
});
