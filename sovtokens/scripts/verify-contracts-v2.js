const { run } = require("hardhat");
const hre = require("hardhat");

async function main() {
  console.log("🔍 Starting Contract Verification with Etherscan API V2...");
  console.log("📅 Using new Etherscan API V2 format for Celo mainnet");

  // Network configuration
  const TESTNET_ADDRESSES = {
    staking: "0x2880B11bcEBF4DB7Bd5A4eE6aA07d3d04377C9A8",
    factory: "0x471ece3750da237f93b8e339c536989b8978a438"
  };

  const MAINNET_ADDRESSES = {
    staking: "0x6aF1Eb2d6C185a2a77c3d6877Dc9A4663CDfEeE4", 
    factory: "0x29f79ACcce642827208e9a1d4ea8d98F6D18cB37"
  };

  // Constructor arguments
  const SOV_TREASURY = "0x53eaf4cd171842d8144e45211308e5d90b4b0088";
  const BASE_TOKEN_CELO = "0x471ece3750da237f93b8e339c536989b8978a438";

  const networkName = hre.network.name;
  const addresses = networkName === "celoMainnet" ? MAINNET_ADDRESSES : TESTNET_ADDRESSES;

  console.log(`\n🌐 Network: ${networkName}`);
  console.log(`🔗 Chain ID: ${hre.network.config.chainId}`);
  
  if (networkName === "celoMainnet") {
    console.log("✅ Using Etherscan API V2 for Celo mainnet verification");
    console.log("🔑 API Key: N6E9QDVAU69TSTXJMC1HNYIDQN4BRTM66Z");
  }

  try {
    console.log(`\n📋 Verifying contracts on ${networkName}...`);

    // 1. Verify SovStaking Contract
    console.log("\n🔐 Verifying SovStaking...");
    console.log(`📍 Address: ${addresses.staking}`);
    console.log(`🏗️  Constructor Args: [${SOV_TREASURY}]`);
    
    await run("verify:verify", {
      address: addresses.staking,
      constructorArguments: [SOV_TREASURY],
      contract: "contracts/sov_token_launcher/SovStaking.sol:SovStaking",
      chainId: hre.network.config.chainId
    });
    
    console.log("✅ SovStaking verified successfully!");

    // 2. Verify SovTokenFactory Contract  
    console.log("\n🏭 Verifying SovTokenFactory...");
    console.log(`📍 Address: ${addresses.factory}`);
    console.log(`🏗️  Constructor Args: [${SOV_TREASURY}, ${addresses.staking}, ${BASE_TOKEN_CELO}]`);
    
    await run("verify:verify", {
      address: addresses.factory,
      constructorArguments: [SOV_TREASURY, addresses.staking, BASE_TOKEN_CELO],
      contract: "contracts/sov_token_launcher/SovTokenFactory.sol:SovTokenFactory"
    });
    
    console.log("✅ SovTokenFactory verified successfully!");

    console.log("\n🎉 All contracts verified successfully!");
    console.log("\n📊 Verification Summary:");
    console.log(`   • SovStaking: ${addresses.staking}`);
    console.log(`   • SovTokenFactory: ${addresses.factory}`);
    console.log(`   • Network: ${networkName}`);
    console.log(`   • API Version: V2 (Etherscan unified API)`);
    
  } catch (error) {
    console.error("\n❌ Verification failed:", error.message);
    
    // Provide helpful error messages
    if (error.message.includes("deprecated V1 endpoint")) {
      console.error("\n💡 This error indicates you're still using the old V1 API.");
      console.error("   Make sure your hardhat.config.js is updated to use:");
      console.error("   apiURL: 'https://api.etherscan.io/v2/api'");
    }
    
    if (error.message.includes("Already Verified")) {
      console.log("\n✅ Contract is already verified - this is not an error!");
    }
    
    if (error.message.includes("Invalid API Key")) {
      console.error("\n🔑 API Key issue detected.");
      console.error("   Make sure your Etherscan API key is correct and has the right permissions.");
    }
    
    throw error;
  }
}

main()
  .then(() => {
    console.log("\n🚀 Verification process completed!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n💥 Verification process failed:", error);
    process.exit(1);
  });
