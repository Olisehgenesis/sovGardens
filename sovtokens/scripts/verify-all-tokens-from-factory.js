const { run } = require("hardhat");
const hre = require("hardhat");
const { ethers } = require("ethers");
const fs = require("fs");

/**
 * Verify all token contracts deployed by the factory
 * 
 * This script:
 * 1. Connects to the factory contract
 * 2. Gets all launch IDs
 * 3. Retrieves each token address
 * 4. Verifies each token contract
 * 
 * Usage:
 * node scripts/verify-all-tokens-from-factory.js
 */

// Configuration
const FACTORY_ADDRESSES = {
  celoMainnet: "0x29f79ACcce642827208e9a1d4ea8d98F6D18cB37",
  celoSepolia: "0x471ece3750da237f93b8e339c536989b8978a438"
};

async function getTokenAddress(factoryContract, launchId) {
  try {
    const launchInfo = await factoryContract.getLaunchInfo(launchId);
    return launchInfo[0]; // tokenAddress is first element
  } catch (error) {
    console.error(`❌ Error getting launch ${launchId}:`, error.message);
    return null;
  }
}

async function getConstructorArgs(tokenAddress, provider) {
  const SovBondingCurveToken = await hre.artifacts.readArtifact("SovBondingCurveToken");
  const abi = SovBondingCurveToken.abi;
  const contract = new ethers.Contract(tokenAddress, abi, provider);
  
  try {
    const [
      name, symbol, baseToken, startPrice, slope, maxSupply,
      treasuryPct, creatorPct, stakingRewardsPct,
      liquidityLockPeriod, creator, sovTreasury, sovStaking, stakingPoolId
    ] = await Promise.all([
      contract.name(),
      contract.symbol(),
      contract.baseToken(),
      contract.startPrice(),
      contract.slope(),
      contract.maxSupply(),
      contract.treasuryPct(),
      contract.creatorPct(),
      contract.stakingRewardsPct(),
      contract.liquidityLockPeriod(),
      contract.creator(),
      contract.sovTreasury(),
      contract.sovStaking(),
      contract.stakingPoolId()
    ]);
    
    const isUncapped = await contract.isUncapped();
    
    return [
      name, symbol, baseToken, startPrice, slope, maxSupply,
      treasuryPct, creatorPct, stakingRewardsPct,
      liquidityLockPeriod, creator, sovTreasury, sovStaking, isUncapped, stakingPoolId
    ];
  } catch (error) {
    console.error(`❌ Error getting constructor args for ${tokenAddress}:`, error.message);
    return null;
  }
}

async function verifyToken(tokenAddress, constructorArgs) {
  try {
    console.log(`\n   ⏳ Verifying ${tokenAddress}...`);
    
    await run("verify:verify", {
      address: tokenAddress,
      constructorArguments: constructorArgs,
      contract: "contracts/sov_token_launcher/SovBondingCurveToken.sol:SovBondingCurveToken",
      noCompile: true
    });
    
    console.log(`   ✅ Verified successfully!`);
    return { success: true, address: tokenAddress };
  } catch (error) {
    if (error.message.includes("Already Verified")) {
      console.log(`   ✅ Already verified`);
      return { success: true, address: tokenAddress, alreadyVerified: true };
    }
    console.error(`   ❌ Failed: ${error.message}`);
    return { success: false, address: tokenAddress, error: error.message };
  }
}

async function main() {
  console.log(`🔍 Verify All Token Contracts from Factory`);
  console.log(`🌐 Network: ${hre.network.name}`);
  console.log(`🔗 Chain ID: ${hre.network.config.chainId}\n`);
  
  const factoryAddress = FACTORY_ADDRESSES[hre.network.name];
  
  if (!factoryAddress) {
    console.error(`❌ No factory address configured for network: ${hre.network.name}`);
    process.exit(1);
  }
  
  console.log(`📍 Factory Address: ${factoryAddress}`);
  
  try {
    // Connect to factory
    const provider = new ethers.providers.JsonRpcProvider(hre.config.networks[hre.network.name].url);
    const SovTokenFactory = await hre.artifacts.readArtifact("SovTokenFactory");
    const factory = new ethers.Contract(factoryAddress, SovTokenFactory.abi, provider);
    
    // Get launch count
    const launchCount = await factory.launchCount();
    console.log(`📊 Total Launches: ${launchCount.toString()}\n`);
    
    if (launchCount.eq(0)) {
      console.log('✅ No tokens to verify');
      process.exit(0);
    }
    
    // Verify each launch
    const results = {
      total: 0,
      verified: 0,
      alreadyVerified: 0,
      failed: 0,
      tokens: []
    };
    
    for (let i = 1; i <= launchCount; i++) {
      console.log(`\n📦 Launch ${i}/${launchCount}:`);
      
      try {
        // Get token address
        const tokenAddress = await getTokenAddress(factory, i);
        
        if (!tokenAddress || tokenAddress === ethers.constants.AddressZero) {
          console.log(`   ⚠️  No token address found`);
          continue;
        }
        
        console.log(`   📍 Token: ${tokenAddress}`);
        
        // Get constructor arguments
        const constructorArgs = await getConstructorArgs(tokenAddress, provider);
        
        if (!constructorArgs) {
          results.failed++;
          results.tokens.push({ launchId: i, address: tokenAddress, success: false });
          continue;
        }
        
        // Verify
        const result = await verifyToken(tokenAddress, constructorArgs);
        results.total++;
        
        if (result.success) {
          if (result.alreadyVerified) {
            results.alreadyVerified++;
          } else {
            results.verified++;
          }
          results.tokens.push({ launchId: i, address: tokenAddress, success: true });
        } else {
          results.failed++;
          results.tokens.push({ launchId: i, address: tokenAddress, success: false });
        }
        
        // Delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.error(`   ❌ Error processing launch ${i}:`, error.message);
        results.failed++;
      }
    }
    
    console.log('\n📊 Summary:');
    console.log(`   Total tokens: ${results.total}`);
    console.log(`   ✅ Verified: ${results.verified}`);
    console.log(`   ✓ Already verified: ${results.alreadyVerified}`);
    console.log(`   ❌ Failed: ${results.failed}`);
    
    // Save results to file
    const outputFile = `verification-results-${hre.network.name}-${Date.now()}.json`;
    fs.writeFileSync(outputFile, JSON.stringify(results, null, 2));
    console.log(`\n💾 Results saved to: ${outputFile}`);
    
  } catch (error) {
    console.error('\n❌ Error:', error);
    process.exit(1);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('\n💥 Process failed:', error);
    process.exit(1);
  });

