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
    
    // Authorize token for staking rewards and update pool
    if (params.stakingRewardsPct > 0 && sovStaking != address(0)) {
      ISovStaking(sovStaking).authorizeToken(tokenAddress, true);
      // Pool staking token will be updated by the bonding curve token itself
    }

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
}