// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "../interfaces/ISovStaking.sol";

contract SovBondingCurveToken is ERC20, ReentrancyGuard, Pausable, Ownable {
  IERC20 public immutable baseToken;
  
  // Bonding curve parameters
  uint256 public immutable startPrice;      // Base price in 18 decimals
  uint256 public immutable slope;           // Price increase per token in 18 decimals
  uint256 public immutable maxSupply;      // Maximum supply (0 for uncapped)
  bool public immutable isUncapped;
  
  // Fee structure (percentages)
  uint8 public immutable treasuryPct;
  uint8 public immutable creatorPct;
  uint8 public immutable stakingRewardsPct;
  uint8 public immutable liquidityPct;
  
  // Addresses
  address public immutable creator;
  address public immutable sovTreasury;
  address public immutable sovStaking;
  uint256 public immutable stakingPoolId;
  
  // Liquidity management
  uint32 public immutable liquidityLockPeriod;
  uint256 public liquidityUnlockTime;
  uint256 public lockedLiquidity;
  bool public liquidityAdded;
  
  // Trading state
  bool public tradingEnabled;
  uint256 public totalBaseTokenCollected;
  
  event Bought(address indexed buyer, uint256 tokenAmount, uint256 baseTokenCost, uint256 newPrice);
  event Sold(address indexed seller, uint256 tokenAmount, uint256 baseTokenReceived, uint256 newPrice);
  event LiquidityLocked(uint256 amount, uint256 unlockTime);
  event FeesDistributed(uint256 treasury, uint256 creator, uint256 staking);
  event TradingEnabled(uint256 timestamp);
  event LiquidityUnlocked(uint256 amount, address to);

  error TradingNotEnabled();

  // Trading history tracking
  struct TradeInfo {
    address user;
    bool isBuy;
    uint256 tokenAmount;
    uint256 baseTokenAmount;
    uint256 price;
    uint256 timestamp;
    uint256 totalSupplyAfter;
  }

  struct UserStats {
    uint256 totalBought;
    uint256 totalSold;
    uint256 totalSpent;
    uint256 totalReceived;
    uint256 firstTradeTime;
    uint256 lastTradeTime;
    uint256 tradeCount;
  }
  error InsufficientPayment();
  error InsufficientTokens();

  // Trading tracking
  mapping(address => UserStats) public userStats;
  mapping(uint256 => TradeInfo) public trades;
  mapping(address => uint256[]) public userTrades;
  uint256 public tradeCount;
  uint256 public allTimeHigh;
  uint256 public allTimeHighTime;
  uint256[] public priceHistory; // Snapshots every 100 trades
  error MaxSupplyExceeded();
  error LiquidityStillLocked();
  error NoLiquidityToUnlock();
  error TransferFailed();

  // name: string, Token name, "Sovereign Bitcoin"
  // symbol: string, Token symbol, "SOV-BTC"
  // baseToken: address, Base token for pricing, WBTC address
  // startPrice: uint256, Starting price in base token, 500000000000000 (0.0005)
  // slope: uint256, Price slope per token, 10000000000000 (0.00001)
  // maxSupply: uint256, Maximum supply (0 for uncapped), 1000000000000000000000000 (1M tokens)
  // treasuryPct: uint8, Treasury fee percentage, 2
  // creatorPct: uint8, Creator fee percentage, 3
  // stakingRewardsPct: uint8, Staking rewards percentage, 0
  // liquidityLockPeriod: uint32, Liquidity lock period in seconds, 2592000 (30 days)
  // creator: address, Creator address, 0x123...
  // sovTreasury: address, SOV treasury address, 0x742d35Cc6634C0532925a3b8D84FA05C5255CCCC
  // sovStaking: address, SOV staking address, 0x456...
  // uncapped: bool, Whether supply is uncapped, false
  // stakingPoolId: uint256, Staking pool ID for rewards, 0
  constructor(
    string memory _name,
    string memory _symbol,
    address _baseToken,
    uint256 _startPrice,
    uint256 _slope,
    uint256 _maxSupply,
    uint8 _treasuryPct,
    uint8 _creatorPct,
    uint8 _stakingRewardsPct,
    uint32 _liquidityLockPeriod,
    address _creator,
    address _sovTreasury,
    address _sovStaking,
    bool _uncapped,
    uint256 _stakingPoolId
  ) ERC20(_name, _symbol) {
    baseToken = IERC20(_baseToken);
    startPrice = _startPrice;
    slope = _slope;
    maxSupply = _maxSupply;
    isUncapped = _uncapped;
    
    treasuryPct = _treasuryPct;
    creatorPct = _creatorPct;
    stakingRewardsPct = _stakingRewardsPct;
    liquidityPct = 100 - _treasuryPct - _creatorPct - _stakingRewardsPct;
    
    creator = _creator;
    sovTreasury = _sovTreasury;
    sovStaking = _sovStaking;
    stakingPoolId = _stakingPoolId;
    
    liquidityLockPeriod = _liquidityLockPeriod;
    
    _transferOwnership(_creator);
    tradingEnabled = true;
    
    // Update staking pool with this token address if staking is enabled
    if (_sovStaking != address(0) && stakingRewardsPct > 0) {
      ISovStaking(_sovStaking).updatePoolStakingToken(_stakingPoolId, address(this));
    }
  }

  function buy(uint256 tokenAmount) external nonReentrant whenNotPaused {
    if (!tradingEnabled) revert TradingNotEnabled();
    if (tokenAmount == 0) return;
    
    uint256 currentSupply = totalSupply();
    if (!isUncapped && currentSupply + tokenAmount > maxSupply) {
      revert MaxSupplyExceeded();
    }
    
    uint256 cost = calculateBuyCost(tokenAmount, currentSupply);
    
    // Transfer base tokens from buyer
    if (!baseToken.transferFrom(msg.sender, address(this), cost)) {
      revert TransferFailed();
    }
    
    // Distribute fees and track liquidity
    _distributeFees(cost);
    totalBaseTokenCollected += cost;
    
    // Mint tokens to buyer
    _mint(msg.sender, tokenAmount);
    
    _recordTrade(msg.sender, true, tokenAmount, cost);
    
    emit Bought(msg.sender, tokenAmount, cost, getCurrentPrice());
  }

  function sell(uint256 tokenAmount) external nonReentrant whenNotPaused {
    if (!tradingEnabled) revert TradingNotEnabled();
    if (tokenAmount == 0) return;
    if (balanceOf(msg.sender) < tokenAmount) revert InsufficientTokens();
    
    uint256 currentSupply = totalSupply();
    uint256 payout = calculateSellPayout(tokenAmount, currentSupply);
    
    // Burn tokens first
    _burn(msg.sender, tokenAmount);
    
    // Calculate available liquidity (excluding locked portion)
    uint256 availableLiquidity = _getAvailableLiquidity();
    if (payout > availableLiquidity) {
      payout = availableLiquidity;
    }
    
    // Transfer payout to seller
    if (!baseToken.transfer(msg.sender, payout)) {
      revert TransferFailed();
    }
    
    _recordTrade(msg.sender, false, tokenAmount, payout);
    
    emit Sold(msg.sender, tokenAmount, payout, getCurrentPrice());
  }

  function calculateBuyCost(uint256 tokenAmount, uint256 currentSupply) public view returns (uint256) {
    // Linear bonding curve: cost = startPrice * n + 0.5 * slope * ((supply + n)^2 - supply^2)
    uint256 linearCost = startPrice * tokenAmount;
    uint256 supplyAfter = currentSupply + tokenAmount;
    uint256 quadraticCost = (slope * (supplyAfter * supplyAfter - currentSupply * currentSupply)) / 2;
    
    return (linearCost + quadraticCost) / 1e18;
  }

  function calculateSellPayout(uint256 tokenAmount, uint256 currentSupply) public view returns (uint256) {
    if (tokenAmount >= currentSupply) tokenAmount = currentSupply;
    
    uint256 newSupply = currentSupply - tokenAmount;
    uint256 linearPayout = startPrice * tokenAmount;
    uint256 quadraticPayout = (slope * (currentSupply * currentSupply - newSupply * newSupply)) / 2;
    
    // Apply sell fee (typically 1% less than buy to prevent arbitrage)
    uint256 totalPayout = (linearPayout + quadraticPayout) / 1e18;
    return (totalPayout * 99) / 100; // 1% sell fee
  }

  function getCurrentPrice() public view returns (uint256) {
    return startPrice + slope * totalSupply();
  }

  function _distributeFees(uint256 totalAmount) internal {
    uint256 treasuryAmount = (totalAmount * treasuryPct) / 100;
    uint256 creatorAmount = (totalAmount * creatorPct) / 100;
    uint256 stakingAmount = (totalAmount * stakingRewardsPct) / 100;
    uint256 liquidityAmount = totalAmount - treasuryAmount - creatorAmount - stakingAmount;
    
    // Transfer fees
    if (treasuryAmount > 0 && sovTreasury != address(0)) {
      baseToken.transfer(sovTreasury, treasuryAmount);
    }
    
    if (creatorAmount > 0) {
      baseToken.transfer(creator, creatorAmount);
    }
    
    if (stakingAmount > 0 && sovStaking != address(0) && stakingRewardsPct > 0) {
      // Approve staking contract to spend the reward tokens
      baseToken.approve(sovStaking, stakingAmount);
      
      // Deposit rewards to the specific staking pool
      ISovStaking(sovStaking).depositRewards(stakingPoolId, stakingAmount);
    }
    
    // Lock liquidity if first time
    if (!liquidityAdded && liquidityAmount > 0) {
      lockedLiquidity = liquidityAmount;
      liquidityUnlockTime = block.timestamp + liquidityLockPeriod;
      liquidityAdded = true;
      
      emit LiquidityLocked(liquidityAmount, liquidityUnlockTime);
    }
    
    emit FeesDistributed(treasuryAmount, creatorAmount, stakingAmount);
  }

  function _getAvailableLiquidity() internal view returns (uint256) {
    uint256 totalBalance = baseToken.balanceOf(address(this));
    if (block.timestamp < liquidityUnlockTime) {
      return totalBalance > lockedLiquidity ? totalBalance - lockedLiquidity : 0;
    }
    return totalBalance;
  }

  function unlockLiquidity() external onlyOwner {
    if (block.timestamp < liquidityUnlockTime) revert LiquidityStillLocked();
    if (lockedLiquidity == 0) revert NoLiquidityToUnlock();
    
    uint256 amountToUnlock = lockedLiquidity;
    lockedLiquidity = 0;
    
    baseToken.transfer(creator, amountToUnlock);
    
    emit LiquidityUnlocked(amountToUnlock, creator);
  }

  function pause() external onlyOwner {
    _pause();
  }

  function unpause() external onlyOwner {
    _unpause();
  }

  function disableTrading() external onlyOwner {
    tradingEnabled = false;
  }

  function enableTrading() external onlyOwner {
    tradingEnabled = true;
    emit TradingEnabled(block.timestamp);
  }

  // View functions for frontend
  function getTokenInfo() external view returns (
    uint256 currentPrice,
    uint256 totalSupply_,
    uint256 maxSupply_,
    uint256 liquidityLocked,
    uint256 unlockTime,
    bool trading
  ) {
    currentPrice = getCurrentPrice();
    totalSupply_ = totalSupply();
    maxSupply_ = maxSupply;
    liquidityLocked = lockedLiquidity;
    unlockTime = liquidityUnlockTime;
    trading = tradingEnabled && !paused();
  }

  function _recordTrade(address user, bool isBuy, uint256 tokenAmount, uint256 baseAmount) internal {
    uint256 currentPrice = getCurrentPrice();
    
    // Record trade
    trades[tradeCount] = TradeInfo({
      user: user,
      isBuy: isBuy,
      tokenAmount: tokenAmount,
      baseTokenAmount: baseAmount,
      price: currentPrice,
      timestamp: block.timestamp,
      totalSupplyAfter: totalSupply()
    });
    
    userTrades[user].push(tradeCount);
    tradeCount++;
    
    // Update user stats
    UserStats storage stats = userStats[user];
    if (stats.firstTradeTime == 0) stats.firstTradeTime = block.timestamp;
    stats.lastTradeTime = block.timestamp;
    stats.tradeCount++;
    
    if (isBuy) {
      stats.totalBought += tokenAmount;
      stats.totalSpent += baseAmount;
    } else {
      stats.totalSold += tokenAmount;
      stats.totalReceived += baseAmount;
    }
    
    // Update all-time high
    if (currentPrice > allTimeHigh) {
      allTimeHigh = currentPrice;
      allTimeHighTime = block.timestamp;
    }
    
    // Record price snapshots every 100 trades
    if (tradeCount % 100 == 0) {
      priceHistory.push(currentPrice);
    }
  }

  // View functions for frontend integration
  function getUserStats(address user) external view returns (
    uint256 totalBought,
    uint256 totalSold,
    uint256 totalSpent,
    uint256 totalReceived,
    uint256 firstTradeTime,
    uint256 lastTradeTime,
    uint256 tradeCount_,
    uint256 currentBalance,
    uint256 unrealizedPnL
  ) {
    UserStats memory stats = userStats[user];
    uint256 balance = balanceOf(user);
    uint256 currentPrice = getCurrentPrice();
    
    // Calculate unrealized P&L
    int256 pnl = 0;
    if (balance > 0) {
      uint256 currentValue = (balance * currentPrice) / 1e18;
      pnl = int256(stats.totalReceived + currentValue) - int256(stats.totalSpent);
    }
    
    return (
      stats.totalBought,
      stats.totalSold,
      stats.totalSpent,
      stats.totalReceived,
      stats.firstTradeTime,
      stats.lastTradeTime,
      stats.tradeCount,
      balance,
      uint256(pnl > 0 ? pnl : -pnl) // Return absolute value, check sign separately
    );
  }
  
  function getUserTrades(address user, uint256 offset, uint256 limit) external view returns (
    TradeInfo[] memory userTradeList,
    uint256 totalTrades
  ) {
    uint256[] memory tradeIds = userTrades[user];
    totalTrades = tradeIds.length;
    
    if (offset >= totalTrades) {
      return (new TradeInfo[](0), totalTrades);
    }
    
    uint256 end = offset + limit;
    if (end > totalTrades) end = totalTrades;
    
    userTradeList = new TradeInfo[](end - offset);
    
    for (uint256 i = offset; i < end; i++) {
      userTradeList[i - offset] = trades[tradeIds[totalTrades - 1 - i]]; // Reverse order (newest first)
    }
  }
  
  function getRecentTrades(uint256 limit) external view returns (TradeInfo[] memory recentTrades) {
    if (tradeCount == 0) return new TradeInfo[](0);
    
    uint256 start = tradeCount > limit ? tradeCount - limit : 0;
    recentTrades = new TradeInfo[](tradeCount - start);
    
    for (uint256 i = start; i < tradeCount; i++) {
      recentTrades[i - start] = trades[tradeCount - 1 - (i - start)]; // Reverse order
    }
  }
  
  function getPriceHistory() external view returns (uint256[] memory) {
    return priceHistory;
  }
  
  function getTradingStats() external view returns (
    uint256 totalTrades,
    uint256 totalVolume,
    uint256 currentPrice,
    uint256 allTimeHigh_,
    uint256 allTimeHighTime_,
    uint256 priceChange24h,
    uint256 volume24h
  ) {
    currentPrice = getCurrentPrice();
    totalTrades = tradeCount;
    allTimeHigh_ = allTimeHigh;
    allTimeHighTime_ = allTimeHighTime;
    
    // Calculate volume from base token collected
    totalVolume = totalBaseTokenCollected;
    
    // Calculate 24h stats
    uint256 timestamp24hAgo = block.timestamp - 24 hours;
    uint256 trades24h = 0;
    uint256 volume24hCalc = 0;
    uint256 price24hAgo = currentPrice;
    
    // Scan recent trades for 24h data
    for (uint256 i = tradeCount; i > 0 && trades[i-1].timestamp >= timestamp24hAgo; i--) {
      trades24h++;
      volume24hCalc += trades[i-1].baseTokenAmount;
      if (i == tradeCount || trades[i-1].timestamp < timestamp24hAgo) {
        price24hAgo = trades[i-1].price;
      }
    }
    
    priceChange24h = currentPrice > price24hAgo 
      ? ((currentPrice - price24hAgo) * 100) / price24hAgo
      : ((price24hAgo - currentPrice) * 100) / price24hAgo;
      
    volume24h = volume24hCalc;
  }
  
  function getHolderInfo(address holder) external view returns (
    uint256 balance,
    uint256 percentage,
    uint256 value,
    bool isCreator
  ) {
    balance = balanceOf(holder);
    uint256 supply = totalSupply();
    percentage = supply > 0 ? (balance * 10000) / supply : 0; // Basis points
    value = (balance * getCurrentPrice()) / 1e18;
    isCreator = holder == creator;
  }
  function simulateBuy(uint256 tokenAmount) external view returns (uint256 cost, uint256 newPrice) {
    cost = calculateBuyCost(tokenAmount, totalSupply());
    newPrice = startPrice + slope * (totalSupply() + tokenAmount);
  }

  function simulateSell(uint256 tokenAmount) external view returns (uint256 payout, uint256 newPrice) {
    uint256 currentSupply = totalSupply();
    payout = calculateSellPayout(tokenAmount, currentSupply);
    newPrice = startPrice + slope * (currentSupply - tokenAmount);
  }
}