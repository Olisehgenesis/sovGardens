const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

describe("SOV Token Launcher", function () {
  async function deployFixture() {
    const [owner, creator, sovTreasury, stakingOwner, buyer1, buyer2] = await ethers.getSigners();

    // Deploy mock base token (WBTC)
    const MockERC20 = await ethers.getContractFactory("MockERC20");
    const baseToken = await MockERC20.deploy("Wrapped Bitcoin", "WBTC");
    
    // Deploy SOV Staking Contract
    const SovStaking = await ethers.getContractFactory("SovStaking");
    const sovStaking = await SovStaking.deploy(sovTreasury.address);
    
    // Deploy SOV Token Factory
    const SovTokenFactory = await ethers.getContractFactory("SovTokenFactory");
    const factory = await SovTokenFactory.deploy(sovTreasury.address, sovStaking.target, baseToken.target);

    // Mint base tokens to buyers
    await baseToken.mint(buyer1.address, ethers.parseEther("1000"));
    await baseToken.mint(buyer2.address, ethers.parseEther("1000"));

    const launchParams = {
      name: "Sovereign Bitcoin",
      symbol: "SOV-BTC",
      baseToken: baseToken.target,
      startPrice: ethers.parseEther("0.0005"), // 0.0005 WBTC per token
      slope: ethers.parseEther("0.00001"),     // 0.00001 WBTC increase per token
      maxSupply: ethers.parseEther("1000000"), // 1M tokens max
      treasuryPct: 2,
      creatorPct: 3,
      stakingRewardsPct: 0,
      liquidityLockPeriod: 30 * 24 * 3600, // 30 days
      creator: creator.address,
      uncapped: false
    };

    return {
      factory,
      sovStaking,
      baseToken,
      launchParams,
      owner,
      creator,
      sovTreasury,
      stakingOwner,
      buyer1,
      buyer2
    };
  }

  describe("Factory", function () {
    it("Should create a new SOV token launch", async function () {
      const { factory, launchParams, creator } = await loadFixture(deployFixture);

      await expect(factory.connect(creator).createLaunch(launchParams))
        .to.emit(factory, "LaunchCreated");

      const launchInfo = await factory.getLaunchInfo(1);
      expect(launchInfo.isActive).to.be.true;
      expect(launchInfo.totalSupply).to.equal(0);
    });

    it("Should reject invalid fee distribution", async function () {
      const { factory, launchParams, creator } = await loadFixture(deployFixture);

      const invalidParams = {
        ...launchParams,
        treasuryPct: 6,
        creatorPct: 5,
        stakingRewardsPct: 1 // Total = 12% > 10%
      };

      await expect(factory.connect(creator).createLaunch(invalidParams))
        .to.be.revertedWithCustomError(factory, "InvalidFeeDistribution");
    });

    it("Should reject liquidity lock period less than 24 hours", async function () {
      const { factory, launchParams, creator } = await loadFixture(deployFixture);

      const invalidParams = {
        ...launchParams,
        liquidityLockPeriod: 12 * 3600 // 12 hours
      };

      await expect(factory.connect(creator).createLaunch(invalidParams))
        .to.be.revertedWithCustomError(factory, "InvalidLockPeriod");
    });
  });

  describe("Bonding Curve Token", function () {
    async function deployTokenFixture() {
      const fixture = await loadFixture(deployFixture);
      const { factory, launchParams, creator } = fixture;

      // Create token launch
      const tx = await factory.connect(creator).createLaunch(launchParams);
      const receipt = await tx.wait();
      
      const launchEvent = receipt.logs.find(log => 
        log.topics[0] === factory.interface.getEvent("LaunchCreated").topicHash
      );
      const decodedEvent = factory.interface.decodeEventLog("LaunchCreated", launchEvent.data, launchEvent.topics);
      const tokenAddress = decodedEvent.token;

      const SovBondingCurveToken = await ethers.getContractFactory("SovBondingCurveToken");
      const token = SovBondingCurveToken.attach(tokenAddress);

      return { ...fixture, token };
    }

    it("Should calculate correct buy cost for linear bonding curve", async function () {
      const { token } = await loadFixture(deployTokenFixture);

      const tokenAmount = ethers.parseEther("1000"); // 1000 tokens
      const currentSupply = 0;
      
      const cost = await token.calculateBuyCost(tokenAmount, currentSupply);
      
      // Expected: startPrice * 1000 + 0.5 * slope * (1000^2 - 0^2)
      // = 0.0005 * 1000 + 0.5 * 0.00001 * 1000000 = 0.5 + 5 = 5.5 WBTC
      expect(cost).to.be.closeTo(ethers.parseEther("5.5"), ethers.parseEther("0.01"));
    });

    it("Should execute buy transaction correctly", async function () {
      const { token, baseToken, buyer1, sovTreasury, creator } = await loadFixture(deployTokenFixture);

      const tokenAmount = ethers.parseEther("100");
      const cost = await token.calculateBuyCost(tokenAmount, 0);
      
      // Approve and buy
      await baseToken.connect(buyer1).approve(token.target, cost);
      
      await expect(token.connect(buyer1).buy(tokenAmount))
        .to.emit(token, "Bought")
        .to.emit(token, "FeesDistributed");

      // Check balances
      expect(await token.balanceOf(buyer1.address)).to.equal(tokenAmount);
      
      // Check fee distribution (2% treasury, 3% creator)
      const treasuryFee = (cost * 2n) / 100n;
      const creatorFee = (cost * 3n) / 100n;
      
      expect(await baseToken.balanceOf(sovTreasury.address)).to.equal(treasuryFee);
      expect(await baseToken.balanceOf(creator.address)).to.equal(creatorFee);
    });

    it("Should execute sell transaction correctly", async function () {
      const { token, baseToken, buyer1 } = await loadFixture(deployTokenFixture);

      const tokenAmount = ethers.parseEther("100");
      const cost = await token.calculateBuyCost(tokenAmount, 0);
      
      // Buy first
      await baseToken.connect(buyer1).approve(token.target, cost);
      await token.connect(buyer1).buy(tokenAmount);
      
      const initialBalance = await baseToken.balanceOf(buyer1.address);
      
      // Sell half
      const sellAmount = ethers.parseEther("50");
      await token.connect(buyer1).sell(sellAmount);
      
      // Check token balance decreased
      expect(await token.balanceOf(buyer1.address)).to.equal(tokenAmount - sellAmount);
      
      // Check base token balance increased
      const finalBalance = await baseToken.balanceOf(buyer1.address);
      expect(finalBalance).to.be.gt(initialBalance);
    });

    it("Should respect max supply limit", async function () {
      const { token, baseToken, buyer1 } = await loadFixture(deployTokenFixture);

      const maxSupply = ethers.parseEther("1000000");
      const excessiveAmount = maxSupply + ethers.parseEther("1");
      
      const cost = await token.calculateBuyCost(excessiveAmount, 0);
      await baseToken.connect(buyer1).approve(token.target, cost);
      
      await expect(token.connect(buyer1).buy(excessiveAmount))
        .to.be.revertedWithCustomError(token, "MaxSupplyExceeded");
    });

    it("Should lock liquidity correctly", async function () {
      const { token, baseToken, buyer1 } = await loadFixture(deployTokenFixture);

      const tokenAmount = ethers.parseEther("100");
      const cost = await token.calculateBuyCost(tokenAmount, 0);
      
      await baseToken.connect(buyer1).approve(token.target, cost);
      await expect(token.connect(buyer1).buy(tokenAmount))
        .to.emit(token, "LiquidityLocked");

      const unlockTime = await token.liquidityUnlockTime();
      expect(unlockTime).to.be.gt(await ethers.provider.getBlock().then(b => b.timestamp));
    });

    it("Should prevent early liquidity unlock", async function () {
      const { token, baseToken, buyer1, creator } = await loadFixture(deployTokenFixture);

      // Make a purchase to lock liquidity
      const tokenAmount = ethers.parseEther("100");
      const cost = await token.calculateBuyCost(tokenAmount, 0);
      
      await baseToken.connect(buyer1).approve(token.target, cost);
      await token.connect(buyer1).buy(tokenAmount);
      
      // Try to unlock immediately (should fail)
      await expect(token.connect(creator).unlockLiquidity())
        .to.be.revertedWithCustomError(token, "LiquidityStillLocked");
    });

    it("Should handle price progression correctly", async function () {
      const { token } = await loadFixture(deployTokenFixture);

      const initialPrice = await token.getCurrentPrice();
      expect(initialPrice).to.equal(ethers.parseEther("0.0005"));

      // After minting 1000 tokens
      const supply = ethers.parseEther("1000");
      const expectedPrice = ethers.parseEther("0.0005") + ethers.parseEther("0.00001") * supply / ethers.parseEther("1");
      
      // Simulate the price at 1000 token supply
      const simulatedPrice = await token.startPrice() + await token.slope() * supply;
      expect(simulatedPrice).to.equal(expectedPrice);
    });

    it("Should allow owner to pause and unpause", async function () {
      const { token, baseToken, buyer1, creator } = await loadFixture(deployTokenFixture);

      // Pause trading
      await token.connect(creator).pause();
      
      const tokenAmount = ethers.parseEther("100");
      const cost = await token.calculateBuyCost(tokenAmount, 0);
      await baseToken.connect(buyer1).approve(token.target, cost);
      
      await expect(token.connect(buyer1).buy(tokenAmount))
        .to.be.revertedWith("Pausable: paused");

      // Unpause and try again
      await token.connect(creator).unpause();
      await expect(token.connect(buyer1).buy(tokenAmount))
        .to.emit(token, "Bought");
    });
  });

  describe("Fee Distribution", function () {
    it("Should distribute fees according to percentages", async function () {
      const { factory, launchParams, creator, sovTreasury } = await loadFixture(deployFixture);

      // Create launch with custom fee distribution
      const customParams = {
        ...launchParams,
        treasuryPct: 5,
        creatorPct: 2,
        stakingRewardsPct: 1 // Total: 8%, Liquidity: 92%
      };

      const tx = await factory.connect(creator).createLaunch(customParams);
      const receipt = await tx.wait();
      
      const launchEvent = receipt.logs.find(log => 
        log.topics[0] === factory.interface.getEvent("LaunchCreated").topicHash
      );
      const decodedEvent = factory.interface.decodeEventLog("LaunchCreated", launchEvent.data, launchEvent.topics);
      
      const SovBondingCurveToken = await ethers.getContractFactory("SovBondingCurveToken");
      const token = SovBondingCurveToken.attach(decodedEvent.token);

      // Verify fee percentages
      expect(await token.treasuryPct()).to.equal(5);
      expect(await token.creatorPct()).to.equal(2);
      expect(await token.stakingRewardsPct()).to.equal(1);
      expect(await token.liquidityPct()).to.equal(92);
    });
  });

  describe("Staking Integration", function () {
    async function deployStakingFixture() {
      const fixture = await loadFixture(deployFixture);
      const { factory, launchParams, creator, sovStaking, baseToken } = fixture;

      // Create launch with staking rewards
      const stakingParams = {
        ...launchParams,
        stakingRewardsPct: 2 // 2% for staking rewards
      };

      const tx = await factory.connect(creator).createLaunch(stakingParams);
      const receipt = await tx.wait();
      
      const launchEvent = receipt.logs.find(log => 
        log.topics[0] === factory.interface.getEvent("LaunchCreated").topicHash
      );
      const decodedEvent = factory.interface.decodeEventLog("LaunchCreated", launchEvent.data, launchEvent.topics);
      const tokenAddress = decodedEvent.token;

      const SovBondingCurveToken = await ethers.getContractFactory("SovBondingCurveToken");
      const token = SovBondingCurveToken.attach(tokenAddress);

      // Mint reward tokens to the staking contract
      await baseToken.mint(sovStaking.target, ethers.parseEther("10000"));

      return { ...fixture, token, sovStaking };
    }

    it("Should create staking pool automatically when staking rewards > 0", async function () {
      const { sovStaking } = await loadFixture(deployStakingFixture);
      
      expect(await sovStaking.poolCount()).to.equal(1);
      
      const poolInfo = await sovStaking.getPoolInfo(0);
      expect(poolInfo.isActive).to.be.true;
    });

    it("Should allow staking of launched tokens", async function () {
      const { token, sovStaking, buyer1, baseToken } = await loadFixture(deployStakingFixture);

      // Buy tokens first
      const tokenAmount = ethers.parseEther("1000");
      const cost = await token.calculateBuyCost(tokenAmount, 0);
      
      await baseToken.connect(buyer1).approve(token.target, cost);
      await token.connect(buyer1).buy(tokenAmount);
      
      // Stake tokens
      const stakeAmount = ethers.parseEther("500");
      await token.connect(buyer1).approve(sovStaking.target, stakeAmount);
      
      await expect(sovStaking.connect(buyer1).stake(0, stakeAmount))
        .to.emit(sovStaking, "Staked");
      
      const userStake = await sovStaking.getUserStake(0, buyer1.address);
      expect(userStake.amount).to.equal(stakeAmount);
    });

    it("Should distribute staking rewards from token purchases", async function () {
      const { token, sovStaking, buyer1, baseToken } = await loadFixture(deployStakingFixture);

      const tokenAmount = ethers.parseEther("1000");
      const cost = await token.calculateBuyCost(tokenAmount, 0);
      
      await baseToken.connect(buyer1).approve(token.target, cost);
      await expect(token.connect(buyer1).buy(tokenAmount))
        .to.emit(sovStaking, "RewardsDeposited");
    });
  });
});
