#!/usr/bin/env node

const axios = require('axios');
const fs = require('fs');
const path = require('path');

console.log("🚀 Sov Token Launcher - Direct Etherscan V2 API Verification");
console.log("=" .repeat(70));

// Configuration
// IMPORTANT: Replace with your actual Etherscan API key from https://etherscan.io/apidashboard
// This key will work across all supported chains in V2 API
const ETHERSCAN_API_KEY = "N6E9QDVAU69TSTXJMC1HNYIDQN4BRTM66Z";
const ETHERSCAN_V2_API_URL = "https://api.etherscan.io/v2/api";

// Contract addresses and constructor arguments
const CONTRACTS = {
  celoMainnet: {
    chainId: 42220,
    staking: {
      address: "0x6aF1Eb2d6C185a2a77c3d6877Dc9A4663CDfEeE4",
      constructorArgs: ["0x53eaf4cd171842d8144e45211308e5d90b4b0088"],
      contractPath: "contracts/sov_token_launcher/SovStaking.sol:SovStaking"
    },
    factory: {
      address: "0x29f79ACcce642827208e9a1d4ea8d98F6D18cB37",
      constructorArgs: [
        "0x53eaf4cd171842d8144e45211308e5d90b4b0088", // treasury
        "0x6aF1Eb2d6C185a2a77c3d6877Dc9A4663CDfEeE4", // staking
        "0x471ece3750da237f93b8e339c536989b8978a438"  // celo token
      ],
      contractPath: "contracts/sov_token_launcher/SovTokenFactory.sol:SovTokenFactory"
    }
  },
  celoTestnet: {
    chainId: 44787,
    staking: {
      address: "0x2880B11bcEBF4DB7Bd5A4eE6aA07d3d04377C9A8",
      constructorArgs: ["0x53eaf4cd171842d8144e45211308e5d90b4b0088"],
      contractPath: "contracts/sov_token_launcher/SovStaking.sol:SovStaking"
    }
  }
};

// Helper function to read contract source code
function readContractSource(contractPath) {
  // Extract the file path from the contract identifier (remove :ContractName part)
  const filePath = contractPath.split(':')[0];
  const fullPath = path.join(process.cwd(), filePath);
  
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Contract file not found: ${fullPath}`);
  }
  return fs.readFileSync(fullPath, 'utf8');
}

// Helper function to get constructor ABI
function getConstructorABI(contractSource) {
  // Extract constructor from contract source
  const constructorMatch = contractSource.match(/constructor\s*\([^)]*\)/);
  if (!constructorMatch) {
    return "[]";
  }
  
  // For now, return empty ABI - Etherscan will auto-detect
  return "[]";
}

// Function to submit verification
async function submitVerification(contractInfo, network) {
  const { address, constructorArgs, contractPath } = contractInfo;
  const chainId = CONTRACTS[network].chainId;
  
  console.log(`\n🔍 Verifying contract at ${address} on chain ${chainId}`);
  console.log(`📁 Contract: ${contractPath}`);
  console.log(`🏗️  Constructor Args: [${constructorArgs.join(', ')}]`);
  
  try {
    // Read contract source
    const sourceCode = readContractSource(contractPath);
    
    // Prepare verification request for V2 API
    const contractName = contractPath.split(':')[1] || contractPath.split('/').pop().replace('.sol', '');
    const constructorArgsEncoded = constructorArgs.map(arg => {
      // Convert address to proper format
      if (arg.startsWith('0x')) {
        return arg.slice(2); // Remove 0x prefix for constructor arguments
      }
      return arg;
    }).join('');
    
    // Create form-encoded data for V2 API
    const verificationData = new URLSearchParams({
      apikey: ETHERSCAN_API_KEY,
      chainid: chainId,
      module: 'contract',
      action: 'verifysourcecode',
      contractaddress: address,
      sourceCode: sourceCode,
      codeformat: 'solidity-single-file',
      contractname: contractName,
      compilerversion: 'v0.8.19+commit.7dd6d404',
      optimizationUsed: '1',
      runs: '200',
      constructorArguements: constructorArgsEncoded
    });
    
    console.log(`📤 Submitting verification request...`);
    
    const response = await axios.post(ETHERSCAN_V2_API_URL, verificationData, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });
    
    console.log(`📊 API Response:`, JSON.stringify(response.data, null, 2));
    
    if (response.data.status === '1') {
      console.log(`✅ Verification submitted successfully!`);
      console.log(`🔗 GUID: ${response.data.result}`);
      console.log(`⏳ Please wait a few minutes for verification to complete.`);
      console.log(`🌐 Check status at: https://celoscan.io/address/${address}#code`);
      return response.data.result;
    } else {
      console.error(`❌ Verification failed: ${response.data.message || 'Unknown error'}`);
      console.error(`📊 Full response:`, JSON.stringify(response.data, null, 2));
      throw new Error(response.data.message || 'Verification failed');
    }
    
  } catch (error) {
    console.error(`💥 Error during verification:`, error.message);
    throw error;
  }
}

// Function to check verification status
async function checkVerificationStatus(guid, address, chainId) {
  console.log(`\n🔍 Checking verification status for ${address}...`);
  
  try {
    const response = await axios.get(ETHERSCAN_V2_API_URL, {
      params: {
        apikey: ETHERSCAN_API_KEY,
        chainid: chainId,
        module: 'contract',
        action: 'checkverifystatus',
        guid: guid
      }
    });
    
    if (response.data.status === '1') {
      console.log(`✅ Contract verified successfully!`);
      console.log(`🌐 View at: https://celoscan.io/address/${address}#code`);
      return true;
    } else if (response.data.result === 'Pending in queue') {
      console.log(`⏳ Verification still pending...`);
      return false;
    } else {
      console.log(`❌ Verification failed: ${response.data.result}`);
      return false;
    }
  } catch (error) {
    console.error(`💥 Error checking status:`, error.message);
    return false;
  }
}

// Main verification function
async function verifyContracts(network) {
  if (!CONTRACTS[network]) {
    throw new Error(`Unsupported network: ${network}`);
  }
  
  const networkConfig = CONTRACTS[network];
  console.log(`\n🌐 Verifying contracts on ${network} (Chain ID: ${networkConfig.chainId})`);
  console.log(`🔑 Using Etherscan API V2`);
  
  const results = {};
  
  // Verify SovStaking
  if (networkConfig.staking) {
    console.log(`\n🔐 Verifying SovStaking...`);
    try {
      const guid = await submitVerification(networkConfig.staking, network);
      results.staking = { guid, address: networkConfig.staking.address };
    } catch (error) {
      console.error(`❌ SovStaking verification failed:`, error.message);
      results.staking = { error: error.message };
    }
  }
  
  // Verify SovTokenFactory
  if (networkConfig.factory) {
    console.log(`\n🏭 Verifying SovTokenFactory...`);
    try {
      const guid = await submitVerification(networkConfig.factory, network);
      results.factory = { guid, address: networkConfig.factory.address };
    } catch (error) {
      console.error(`❌ SovTokenFactory verification failed:`, error.message);
      results.factory = { error: error.message };
    }
  }
  
  return results;
}

// Interactive menu
function showMenu() {
  console.log("\n📋 Available verification options:");
  console.log("1. Verify on Celo Mainnet");
  console.log("2. Verify on Celo Testnet");
  console.log("3. Check verification status");
  console.log("4. Exit");
}

// Main execution
async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    // Interactive mode
    const readline = require('readline');
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
    
    showMenu();
    
    rl.question('\n🔢 Select an option (1-4): ', async (answer) => {
      switch(answer.trim()) {
        case '1':
          try {
            await verifyContracts('celoMainnet');
          } catch (error) {
            console.error("❌ Verification failed:", error.message);
          }
          break;
          
        case '2':
          try {
            await verifyContracts('celoTestnet');
          } catch (error) {
            console.error("❌ Verification failed:", error.message);
          }
          break;
          
        case '3':
          console.log("🔍 Status checking feature coming soon...");
          break;
          
        case '4':
          console.log("👋 Goodbye!");
          break;
          
        default:
          console.log("❌ Invalid option. Please select 1, 2, 3, or 4.");
          break;
      }
      
      rl.close();
    });
  } else {
    // Command line mode
    const network = args[0];
    try {
      await verifyContracts(network);
    } catch (error) {
      console.error("❌ Verification failed:", error.message);
      process.exit(1);
    }
  }
}

// Handle errors
process.on('unhandledRejection', (error) => {
  console.error('💥 Unhandled error:', error.message);
  process.exit(1);
});

// Run the script
main().catch((error) => {
  console.error('💥 Script failed:', error.message);
  process.exit(1);
});
