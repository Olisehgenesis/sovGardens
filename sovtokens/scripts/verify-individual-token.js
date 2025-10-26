const { run } = require("hardhat");
const hre = require("hardhat");
const { ethers } = require("ethers");

/**
 * Verify an individual token contract that was deployed by the factory
 * 
 * Usage:
 * node scripts/verify-individual-token.js <tokenAddress>
 * 
 * Example:
 * node scripts/verify-individual-token.js 0x1234567890abcdef1234567890abcdef12345678
 */

// Helper function to get constructor arguments from deployed contract
async function getConstructorArgs(tokenAddress, provider) {
  console.log(`📋 Fetching constructor arguments for token at ${tokenAddress}...`);
  
  // Create contract instance
  const SovBondingCurveToken = await hre.artifacts.readArtifact(
    "SovBondingCurveToken"
  );
  const abi = SovBondingCurveToken.abi;
  const contract = new ethers.Contract(tokenAddress, abi, provider);
  
  try {
    // Fetch all constructor parameters
    const [name, symbol, baseToken, startPrice, slope, maxSupply] = await Promise.all([
      contract.name(),
      contract.symbol(),
      contract.baseToken(),
      contract.startPrice(),
      contract.slope(),
      contract.maxSupply()
    ]);
    
    // Fetch immutable parameters
    const [treasuryPct, creatorPct, stakingRewardsPct, liquidityLockPeriod, creator, sovTreasury, sovStaking, stakingPoolId] = await Promise.all([
      contract.treasuryPct(),
      contract.creatorPct(),
      contract.stakingRewardsPct(),
      contract.liquidityLockPeriod(),
      contract.creator(),
      contract.sovTreasury(),
      contract.sovStaking(),
      contract.stakingPoolId()
    ]);
    
    // Check if uncapped
    const isUncapped = await contract.isUncapped();
    
    console.log('✅ Fetched parameters:');
    console.log(`  Name: ${name}`);
    console.log(`  Symbol: ${symbol}`);
    console.log(`  Base Token: ${baseToken}`);
    console.log(`  Start Price: ${ethers.utils.formatEther(startPrice)}`);
    console.log(`  Slope: ${ethers.utils.formatEther(slope)}`);
    console.log(`  Max Supply: ${ethers.utils.formatEther(maxSupply)}`);
    console.log(`  Treasury %: ${treasuryPct}`);
    console.log(`  Creator %: ${creatorPct}`);
    console.log(`  Staking Rewards %: ${stakingRewardsPct}`);
    console.log(`  Lock Period: ${liquidityLockPeriod}`);
    console.log(`  Creator: ${creator}`);
    console.log(`  Treasury: ${sovTreasury}`);
    console.log(`  Staking: ${sovStaking}`);
    console.log(`  Pool ID: ${stakingPoolId}`);
    console.log(`  Uncapped: ${isUncapped}`);
    
    // Return constructor arguments in the correct order
    return [
      name,
      symbol,
      baseToken,
      startPrice,
      slope,
      maxSupply,
      treasuryPct,
      creatorPct,
      stakingRewardsPct,
      liquidityLockPeriod,
      creator,
      sovTreasury,
      sovStaking,
      isUncapped,
      stakingPoolId
    ];
  } catch (error) {
    console.error('❌ Error fetching constructor arguments:', error);
    throw error;
  }
}

async function main() {
  const tokenAddress = process.argv[2];
  
  if (!tokenAddress) {
    console.error('❌ Error: Token address is required');
    console.log('\nUsage:');
    console.log('  node scripts/verify-individual-token.js <tokenAddress>');
    console.log('\nExample:');
    console.log('  node scripts/verify-individual-token.js 0x1234567890abcdef1234567890abcdef12345678');
    process.exit(1);
  }
  
  console.log(`🔍 Verifying Individual Token Contract`);
  console.log(`📍 Address: ${tokenAddress}`);
  console.log(`🌐 Network: ${hre.network.name}`);
  console.log(`🔗 Chain ID: ${hre.network.config.chainId}\n`);
  
  try {
    // Get provider
    const provider = new ethers.providers.JsonRpcProvider(hre.config.networks[hre.network.name].url);
    
    // Get constructor arguments
    const constructorArgs = await getConstructorArgs(tokenAddress, provider);
    
    console.log('\n🔐 Verifying token contract...');
    console.log(`📦 Constructor Arguments: ${constructorArgs.length} parameters`);
    
    await run("verify:verify", {
      address: tokenAddress,
      constructorArguments: constructorArgs,
      contract: "contracts/sov_token_launcher/SovBondingCurveToken.sol:SovBondingCurveToken"
    });
    
    console.log('\n✅ Token verified successfully!');
    console.log(`📊 View on explorer: https://celoscan.io/address/${tokenAddress}`);
    
  } catch (error) {
    console.error('\n❌ Verification failed:', error.message);
    
    if (error.message.includes("Already Verified")) {
      console.log('\n✅ Contract is already verified - this is not an error!');
      process.exit(0);
    }
    
    console.error('❌ Error details:', error);
    throw error;
  }
}

main()
  .then(() => {
    console.log('\n🚀 Verification process completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Verification process failed:', error);
    process.exit(1);
  });

