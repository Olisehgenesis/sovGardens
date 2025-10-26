const { run } = require("hardhat");

async function main() {
  console.log("🔍 Starting Contract Verification...");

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
  const addresses = networkName === "celo" ? MAINNET_ADDRESSES : TESTNET_ADDRESSES;

  try {
    console.log(`\n📋 Verifying on ${networkName}...`);

    // 1. Verify SovStaking Contract
    console.log("\n🔐 Verifying SovStaking...");
    await run("verify:verify", {
      address: addresses.staking,
      constructorArguments: [SOV_TREASURY],
      contract: "contracts/sov_token_launcher/SovStaking.sol:SovStaking"
    });

    // 2. Verify SovTokenFactory Contract  
    console.log("\n🏭 Verifying SovTokenFactory...");
    await run("verify:verify", {
      address: addresses.factory,
      constructorArguments: [SOV_TREASURY, addresses.staking, BASE_TOKEN_CELO],
      contract: "contracts/sov_token_launcher/SovTokenFactory.sol:SovTokenFactory"
    });

    console.log("\n✅ All contracts verified successfully!");
    
  } catch (error) {
    console.error("❌ Verification failed:", error);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
