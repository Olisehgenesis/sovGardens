// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "../interfaces/ISovStaking.sol";
import "./SovBondingCurveToken.sol";

contract SovTokenFactory is Ownable, ReentrancyGuard {
  struct LaunchParams {
    string name;
    string symbol;
    address baseToken;
    uint256 startPrice;
    uint256 slope;
    uint256 maxSupply;
    uint8 treasuryPct;
    uint8 creatorPct;
    uint8 stakingRewardsPct;
    uint256 stakingPoolId;
    uint32 liquidityLockPeriod;
    address creator;
    bool uncapped;
  }

  address public sovTreasury;
  address public sovStaking;
  address public baseRewardToken; // Default reward token for staking pools
  
  // Analytics tracking
  mapping(address => uint256[]) public creatorTokens;
  mapping(address => uint256[]) public baseTokenToLaunches; // baseToken -> launchIds
  mapping(uint256 => uint256) public launchToTimestamp;
  uint256[] public activeLaunches;
  uint256 public totalVolumeAllTokens;
  
  // Market stats
  uint256 public launchCount;
  
  mapping(uint256 => address) public launches;
  mapping(address => bool) public isValidLaunch;
  mapping(address => uint256) public creatorLaunches;

  event LaunchCreated(
    uint256 indexed launchId,
    address indexed token,
    address indexed creator,
    string name,
    string symbol,
    address baseToken
  );

  error InvalidFeeDistribution();
  error InvalidLockPeriod();
  error InvalidBaseToken();
  error InvalidCreator();
  error StakingNotSet();

  // sovTreasury: address, SOV DAO treasury address, 0x742d35Cc6634C0532925a3b8D84FA05C5255CCCC
  // sovStaking: address, SOV staking contract address, 0x0000000000000000000000000000000000000000
  // baseRewardToken: address, Default reward token for staking, WBTC or native token
  constructor(address _sovTreasury, address _sovStaking, address _baseRewardToken) {
    if (_sovTreasury == address(0)) revert InvalidCreator();
    sovTreasury = _sovTreasury;
    sovStaking = _sovStaking;
    baseRewardToken = _baseRewardToken;
  }

  function createLaunch(LaunchParams calldata params) external nonReentrant returns (address tokenAddress) {
    // Validate parameters
    if (params.creator == address(0)) revert InvalidCreator();
    if (params.baseToken == address(0)) revert InvalidBaseToken();
    if (params.liquidityLockPeriod < 24 hours) revert InvalidLockPeriod();
    
    uint8 totalFeePct = params.treasuryPct + params.creatorPct + params.stakingRewardsPct;
    if (totalFeePct > 10) revert InvalidFeeDistribution();

    uint256 stakingPoolId = 0;
    
    // Create staking pool if staking rewards > 0 and staking contract exists
    if (params.stakingRewardsPct > 0 && sovStaking != address(0)) {
      // Create pool for this token in staking contract
      ISovStaking(sovStaking).createPool(
        address(0), // Will be set to token address after deployment
        baseRewardToken,
        0 // Initial reward rate, can be updated later
      );
      stakingPoolId = ISovStaking(sovStaking).poolCount() - 1;
    }

    // Deploy new bonding curve token
    SovBondingCurveToken newToken = new SovBondingCurveToken(
      params.name,
      params.symbol,
      params.baseToken,
      params.startPrice,
      params.slope,
      params.maxSupply,
      params.treasuryPct,
      params.creatorPct,
      params.stakingRewardsPct,
      params.liquidityLockPeriod,
      params.creator,
      sovTreasury,
      sovStaking,
      params.uncapped,
      stakingPoolId
    );

    tokenAddress = address(newToken);
    
    // Register launch
    launchCount++;
    launches[launchCount] = tokenAddress;
    isValidLaunch[tokenAddress] = true;
    creatorLaunches[params.creator]++;
    creatorTokens[params.creator].push(launchCount);
    baseTokenToLaunches[params.baseToken].push(launchCount);
    
    // Authorize token for staking rewards and update pool
    if (params.stakingRewardsPct > 0 && sovStaking != address(0)) {
      ISovStaking(sovStaking).authorizeToken(tokenAddress, true);
      // Pool staking token will be updated by the bonding curve token itself
    }

    launchToTimestamp[launchCount] = block.timestamp;
    activeLaunches.push(launchCount);

    emit LaunchCreated(
      launchCount,
      tokenAddress,
      params.creator,
      params.name,
      params.symbol,
      params.baseToken
    );
  }

  function getLaunchInfo(uint256 launchId) external view returns (
    address tokenAddress,
    bool isActive,
    uint256 totalSupply,
    uint256 currentPrice,
    uint256 liquidityLockedUntil
  ) {
    tokenAddress = launches[launchId];
    if (tokenAddress == address(0)) return (address(0), false, 0, 0, 0);
    
    SovBondingCurveToken token = SovBondingCurveToken(tokenAddress);
    isActive = isValidLaunch[tokenAddress] && !token.paused();
    totalSupply = token.totalSupply();
    currentPrice = token.getCurrentPrice();
    liquidityLockedUntil = token.liquidityUnlockTime();
  }

  function setSovTreasury(address _newTreasury) external onlyOwner {
    if (_newTreasury == address(0)) revert InvalidCreator();
    sovTreasury = _newTreasury;
  }

  function setSovStaking(address _newStaking) external onlyOwner {
    sovStaking = _newStaking;
  }
  
  function setBaseRewardToken(address _newBaseRewardToken) external onlyOwner {
    baseRewardToken = _newBaseRewardToken;
  }

  // View functions for frontend integration
  function getTokensByBaseToken(address baseToken) external view returns (
    uint256[] memory launchIds,
    address[] memory tokenAddresses,
    string[] memory names,
    string[] memory symbols,
    uint256[] memory currentPrices,
    uint256[] memory totalSupplies
  ) {
    uint256[] memory launches_ = baseTokenToLaunches[baseToken];
    uint256 activeCount = 0;
    
    // Count active launches
    for (uint256 i = 0; i < launches_.length; i++) {
      if (isValidLaunch[launches[launches_[i]]]) {
        activeCount++;
      }
    }
    
    launchIds = new uint256[](activeCount);
    tokenAddresses = new address[](activeCount);
    names = new string[](activeCount);
    symbols = new string[](activeCount);
    currentPrices = new uint256[](activeCount);
    totalSupplies = new uint256[](activeCount);
    
    uint256 index = 0;
    for (uint256 i = 0; i < launches_.length; i++) {
      uint256 launchId = launches_[i];
      address tokenAddress = launches[launchId];
      
      if (isValidLaunch[tokenAddress]) {
        SovBondingCurveToken token = SovBondingCurveToken(tokenAddress);
        
        launchIds[index] = launchId;
        tokenAddresses[index] = tokenAddress;
        names[index] = token.name();
        symbols[index] = token.symbol();
        currentPrices[index] = token.getCurrentPrice();
        totalSupplies[index] = token.totalSupply();
        index++;
      }
    }
  }
  
  function getCreatorTokens(address creator) external view returns (
    uint256[] memory launchIds,
    address[] memory tokenAddresses,
    string[] memory names,
    uint256[] memory currentPrices,
    bool[] memory isActiveList
  ) {
    uint256[] memory launches_ = creatorTokens[creator];
    
    launchIds = new uint256[](launches_.length);
    tokenAddresses = new address[](launches_.length);
    names = new string[](launches_.length);
    currentPrices = new uint256[](launches_.length);
    isActiveList = new bool[](launches_.length);
    
    for (uint256 i = 0; i < launches_.length; i++) {
      uint256 launchId = launches_[i];
      address tokenAddress = launches[launchId];
      
      launchIds[i] = launchId;
      tokenAddresses[i] = tokenAddress;
      isActiveList[i] = isValidLaunch[tokenAddress];
      
      if (tokenAddress != address(0)) {
        try SovBondingCurveToken(tokenAddress).name() returns (string memory name) {
          names[i] = name;
        } catch {
          names[i] = "Unknown";
        }
        
        try SovBondingCurveToken(tokenAddress).getCurrentPrice() returns (uint256 price) {
          currentPrices[i] = price;
        } catch {
          currentPrices[i] = 0;
        }
      }
    }
  }
  
  function getMarketOverview() external view returns (
    uint256 totalLaunches,
    uint256 activeLaunches_,
    uint256 totalVolume,
    address[] memory topTokens,
    uint256[] memory topVolumes,
    uint256[] memory topPrices
  ) {
    totalLaunches = launchCount;
    totalVolume = totalVolumeAllTokens;
    
    // Count active launches
    activeLaunches_ = 0;
    for (uint256 i = 1; i <= launchCount; i++) {
      if (isValidLaunch[launches[i]]) {
        activeLaunches_++;
      }
    }
    
    // Get top 10 tokens by volume (simplified)
    uint256 topCount = activeLaunches_ > 10 ? 10 : activeLaunches_;
    topTokens = new address[](topCount);
    topVolumes = new uint256[](topCount);
    topPrices = new uint256[](topCount);
    
    uint256 index = 0;
    for (uint256 i = launchCount; i >= 1 && index < topCount; i--) {
      address tokenAddress = launches[i];
      if (isValidLaunch[tokenAddress]) {
        SovBondingCurveToken token = SovBondingCurveToken(tokenAddress);
        
        topTokens[index] = tokenAddress;
        topVolumes[index] = token.totalBaseTokenCollected();
        topPrices[index] = token.getCurrentPrice();
        index++;
      }
    }
  }
  
  function getRecentLaunches(uint256 limit) external view returns (
    uint256[] memory launchIds,
    address[] memory tokenAddresses,
    string[] memory names,
    string[] memory symbols,
    address[] memory creators,
    uint256[] memory timestamps
  ) {
    uint256 start = launchCount > limit ? launchCount - limit + 1 : 1;
    uint256 count = launchCount - start + 1;
    
    launchIds = new uint256[](count);
    tokenAddresses = new address[](count);
    names = new string[](count);
    symbols = new string[](count);
    creators = new address[](count);
    timestamps = new uint256[](count);
    
    for (uint256 i = 0; i < count; i++) {
      uint256 launchId = launchCount - i;
      address tokenAddress = launches[launchId];
      
      launchIds[i] = launchId;
      tokenAddresses[i] = tokenAddress;
      timestamps[i] = launchToTimestamp[launchId];
      
      if (tokenAddress != address(0)) {
        SovBondingCurveToken token = SovBondingCurveToken(tokenAddress);
        names[i] = token.name();
        symbols[i] = token.symbol();
        creators[i] = token.creator();
      }
    }
  }
  
  function searchTokens(string calldata searchTerm) external view returns (
    uint256[] memory launchIds,
    address[] memory tokenAddresses,
    string[] memory names,
    string[] memory symbols,
    uint256[] memory currentPrices
  ) {
    // Simple search implementation - in production, use more sophisticated search
    uint256 maxResults = 20;
    uint256[] memory tempIds = new uint256[](maxResults);
    address[] memory tempAddresses = new address[](maxResults);
    string[] memory tempNames = new string[](maxResults);
    string[] memory tempSymbols = new string[](maxResults);
    uint256[] memory tempPrices = new uint256[](maxResults);
    
    uint256 resultCount = 0;
    
    for (uint256 i = 1; i <= launchCount && resultCount < maxResults; i++) {
      address tokenAddress = launches[i];
      if (isValidLaunch[tokenAddress]) {
        SovBondingCurveToken token = SovBondingCurveToken(tokenAddress);
        string memory name = token.name();
        string memory symbol = token.symbol();
        
        // Basic string matching (case-sensitive)
        if (_contains(name, searchTerm) || _contains(symbol, searchTerm)) {
          tempIds[resultCount] = i;
          tempAddresses[resultCount] = tokenAddress;
          tempNames[resultCount] = name;
          tempSymbols[resultCount] = symbol;
          tempPrices[resultCount] = token.getCurrentPrice();
          resultCount++;
        }
      }
    }
    
    // Resize arrays to actual results
    launchIds = new uint256[](resultCount);
    tokenAddresses = new address[](resultCount);
    names = new string[](resultCount);
    symbols = new string[](resultCount);
    currentPrices = new uint256[](resultCount);
    
    for (uint256 i = 0; i < resultCount; i++) {
      launchIds[i] = tempIds[i];
      tokenAddresses[i] = tempAddresses[i];
      names[i] = tempNames[i];
      symbols[i] = tempSymbols[i];
      currentPrices[i] = tempPrices[i];
    }
  }
  
  // Helper function for basic string search
  function _contains(string memory source, string memory target) internal pure returns (bool) {
    bytes memory sourceBytes = bytes(source);
    bytes memory targetBytes = bytes(target);
    
    if (targetBytes.length == 0) return true;
    if (targetBytes.length > sourceBytes.length) return false;
    
    for (uint256 i = 0; i <= sourceBytes.length - targetBytes.length; i++) {
      bool found = true;
      for (uint256 j = 0; j < targetBytes.length; j++) {
        if (sourceBytes[i + j] != targetBytes[j]) {
          found = false;
          break;
        }
      }
      if (found) return true;
    }
    
    return false;
  }
}