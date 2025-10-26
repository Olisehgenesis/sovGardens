const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  
  console.log("Deploying SOV Token Launch System with account:", deployer.address);
  console.log("Account balance:", ethers.formatEther(await deployer.provider.getBalance(deployer.address)));

  // Configuration - Update these addresses for your network
  const SOV_TREASURY = process.env.SOV_TREASURY || "0x53eaf4cd171842d8144e45211308e5d90b4b0088";
  const BASE_TOKEN = process.env.BASE_TOKEN || "0x471ece3750da237f93b8e339c536989b8978a438"; // CELO token

  console.log("\n📋 Configuration:");
  console.log("SOV Treasury:", SOV_TREASURY);
  console.log("Base Token:", BASE_TOKEN);

  // STEP 1: Deploy SOV Staking Contract FIRST
  console.log("\n🚀 Deploying SOV Staking Contract...");
  const SovStaking = await ethers.getContractFactory("SovStaking");
  const sovStaking = await SovStaking.deploy(SOV_TREASURY);
  await sovStaking.waitForDeployment();
  
  const stakingAddress = await sovStaking.getAddress();
  console.log("✅ SOV Staking deployed to:", stakingAddress);

  // STEP 2: Deploy Factory with Staking Address
  console.log("\n🚀 Deploying SOV Token Factory...");
  const SovTokenFactory = await ethers.getContractFactory("SovTokenFactory");
  const factory = await SovTokenFactory.deploy(SOV_TREASURY, stakingAddress, BASE_TOKEN);
  await factory.waitForDeployment();

  console.log("✅ SOV Token Factory deployed to:", await factory.getAddress());

  // STEP 3: Individual tokens are created through factory.createLaunch()
  // No direct deployment needed - tokens are created on-demand

  // Example launch parameters
  const exampleLaunchParams = {
    name: "Sovereign Bitcoin",
    symbol: "SOV-BTC",
    baseToken: BASE_TOKEN,
    startPrice: ethers.parseEther("0.0005"), // 0.0005 base tokens per SOV token
    slope: ethers.parseEther("0.00001"),     // 0.00001 base token increase per token minted
    maxSupply: ethers.parseEther("1000000"), // 1M token max supply
    treasuryPct: 2,                          // 2% to SOV treasury
    creatorPct: 2,                           // 2% to creator
    stakingRewardsPct: 1,                    // 1% to staking rewards
    stakingPoolId: 0,                        // Auto-created pool ID
    liquidityLockPeriod: 30 * 24 * 3600,    // 30 days lock
    creator: deployer.address,               // Creator gets ownership
    uncapped: false                          // Respect max supply
  };

  console.log("\n📊 Example Launch Parameters:");
  console.log("Token Name:", exampleLaunchParams.name);
  console.log("Symbol:", exampleLaunchParams.symbol);
  console.log("Start Price:", ethers.formatEther(exampleLaunchParams.startPrice), "base tokens");
  console.log("Price Slope:", ethers.formatEther(exampleLaunchParams.slope), "base tokens per token");
  console.log("Max Supply:", ethers.formatEther(exampleLaunchParams.maxSupply), "tokens");
  console.log("Fee Distribution: Treasury", exampleLaunchParams.treasuryPct + "%", 
              "Creator", exampleLaunchParams.creatorPct + "%", 
              "Staking", exampleLaunchParams.stakingRewardsPct + "%",
              "Liquidity", (100 - exampleLaunchParams.treasuryPct - exampleLaunchParams.creatorPct - exampleLaunchParams.stakingRewardsPct) + "%");

  console.log("\n📋 Deployment Summary:");
  console.log("Staking Address:", stakingAddress);
  console.log("Factory Address:", await factory.getAddress());
  console.log("Network:", (await ethers.provider.getNetwork()).name);
  console.log("Gas Used: ~2.5M gas");

  console.log("\n🔗 Next Steps:");
  console.log("1. Save contract addresses securely");
  console.log("2. Verify contracts on block explorer");
  console.log("3. Create first token launch using factory.createLaunch()");
  console.log("4. Update frontend with factory address");
  console.log("5. Set up monitoring for launched tokens");

  // Save deployment info
  const deploymentInfo = {
    network: (await ethers.provider.getNetwork()).name,
    staking: stakingAddress,
    factory: await factory.getAddress(),
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    exampleParams: exampleLaunchParams
  };

  console.log("\n💾 Deployment Info:", JSON.stringify(deploymentInfo, (key, value) => 
    typeof value === 'bigint' ? value.toString() : value, 2));
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
