// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract SovStaking is ReentrancyGuard, Pausable, Ownable {
  using SafeERC20 for IERC20;

  struct StakeInfo {
    uint256 amount;
    uint256 rewardDebt;
    uint256 stakedAt;
    uint256 lastClaimAt;
  }

  struct PoolInfo {
    IERC20 stakingToken;
    IERC20 rewardToken;
    uint256 totalStaked;
    uint256 rewardRate; // rewards per second per token
    uint256 lastRewardTime;
    uint256 accRewardPerShare;
    bool isActive;
  }

  // Pool management
  mapping(uint256 => PoolInfo) public pools;
  mapping(uint256 => mapping(address => StakeInfo)) public stakes;
  mapping(address => uint256[]) public userPools;
  
  uint256 public poolCount;
  uint256 public constant PRECISION = 1e18;
  
  // SOV ecosystem addresses
  address public sovTreasury;
  mapping(address => bool) public authorizedTokens; // SOV launched tokens
  
  event PoolCreated(uint256 indexed poolId, address stakingToken, address rewardToken, uint256 rewardRate);
  event Staked(uint256 indexed poolId, address indexed user, uint256 amount);
  event Unstaked(uint256 indexed poolId, address indexed user, uint256 amount);
  event RewardsClaimed(uint256 indexed poolId, address indexed user, uint256 amount);
  event RewardsDeposited(uint256 indexed poolId, uint256 amount);
  event PoolUpdated(uint256 indexed poolId, uint256 newRewardRate);

  error PoolNotActive();
  error InsufficientStake();
  error InvalidAmount();
  error UnauthorizedToken();
  error PoolNotFound();

  // sovTreasury: address, SOV treasury for admin functions, 0x53eaf4cd171842d8144e45211308e5d90b4b0088
  constructor(address _sovTreasury) {
    sovTreasury = _sovTreasury;
  }

  function createPool(
    address _stakingToken,
    address _rewardToken,
    uint256 _rewardRate
  ) external onlyOwner returns (uint256 poolId) {
    poolId = poolCount++;
    
    pools[poolId] = PoolInfo({
      stakingToken: IERC20(_stakingToken),
      rewardToken: IERC20(_rewardToken),
      totalStaked: 0,
      rewardRate: _rewardRate,
      lastRewardTime: block.timestamp,
      accRewardPerShare: 0,
      isActive: true
    });
    
    authorizedTokens[_stakingToken] = true;
    
    emit PoolCreated(poolId, _stakingToken, _rewardToken, _rewardRate);
  }

  function stake(uint256 _poolId, uint256 _amount) external nonReentrant whenNotPaused {
    if (_poolId >= poolCount) revert PoolNotFound();
    if (_amount == 0) revert InvalidAmount();
    
    PoolInfo storage pool = pools[_poolId];
    if (!pool.isActive) revert PoolNotActive();
    
    StakeInfo storage userStake = stakes[_poolId][msg.sender];
    
    updatePool(_poolId);
    
    // Claim existing rewards if any
    if (userStake.amount > 0) {
      uint256 pending = (userStake.amount * pool.accRewardPerShare / PRECISION) - userStake.rewardDebt;
      if (pending > 0) {
        pool.rewardToken.safeTransfer(msg.sender, pending);
        emit RewardsClaimed(_poolId, msg.sender, pending);
      }
    }
    
    // Add to user pools tracking if first stake
    if (userStake.amount == 0) {
      userPools[msg.sender].push(_poolId);
      userStake.stakedAt = block.timestamp;
    }
    
    // Transfer staking tokens
    pool.stakingToken.safeTransferFrom(msg.sender, address(this), _amount);
    
    // Update stake info
    userStake.amount += _amount;
    userStake.rewardDebt = userStake.amount * pool.accRewardPerShare / PRECISION;
    userStake.lastClaimAt = block.timestamp;
    
    pool.totalStaked += _amount;
    
    emit Staked(_poolId, msg.sender, _amount);
  }

  function unstake(uint256 _poolId, uint256 _amount) external nonReentrant {
    if (_poolId >= poolCount) revert PoolNotFound();
    if (_amount == 0) revert InvalidAmount();
    
    PoolInfo storage pool = pools[_poolId];
    StakeInfo storage userStake = stakes[_poolId][msg.sender];
    
    if (userStake.amount < _amount) revert InsufficientStake();
    
    updatePool(_poolId);
    
    // Calculate and transfer pending rewards
    uint256 pending = (userStake.amount * pool.accRewardPerShare / PRECISION) - userStake.rewardDebt;
    if (pending > 0) {
      pool.rewardToken.safeTransfer(msg.sender, pending);
      emit RewardsClaimed(_poolId, msg.sender, pending);
    }
    
    // Update stake info
    userStake.amount -= _amount;
    userStake.rewardDebt = userStake.amount * pool.accRewardPerShare / PRECISION;
    userStake.lastClaimAt = block.timestamp;
    
    pool.totalStaked -= _amount;
    
    // Transfer staking tokens back
    pool.stakingToken.safeTransfer(msg.sender, _amount);
    
    emit Unstaked(_poolId, msg.sender, _amount);
  }

  function claimRewards(uint256 _poolId) external nonReentrant {
    if (_poolId >= poolCount) revert PoolNotFound();
    
    PoolInfo storage pool = pools[_poolId];
    StakeInfo storage userStake = stakes[_poolId][msg.sender];
    
    if (userStake.amount == 0) return;
    
    updatePool(_poolId);
    
    uint256 pending = (userStake.amount * pool.accRewardPerShare / PRECISION) - userStake.rewardDebt;
    
    if (pending > 0) {
      userStake.rewardDebt = userStake.amount * pool.accRewardPerShare / PRECISION;
      userStake.lastClaimAt = block.timestamp;
      
      pool.rewardToken.safeTransfer(msg.sender, pending);
      emit RewardsClaimed(_poolId, msg.sender, pending);
    }
  }

  function updatePool(uint256 _poolId) public {
    PoolInfo storage pool = pools[_poolId];
    
    if (block.timestamp <= pool.lastRewardTime || pool.totalStaked == 0) {
      pool.lastRewardTime = block.timestamp;
      return;
    }
    
    uint256 timeDiff = block.timestamp - pool.lastRewardTime;
    uint256 rewards = timeDiff * pool.rewardRate;
    
    pool.accRewardPerShare += (rewards * PRECISION) / pool.totalStaked;
    pool.lastRewardTime = block.timestamp;
  }

  // Called by bonding curve tokens to deposit staking rewards
  function depositRewards(uint256 _poolId, uint256 _amount) external {
    if (_poolId >= poolCount) revert PoolNotFound();
    if (!authorizedTokens[msg.sender]) revert UnauthorizedToken();
    
    PoolInfo storage pool = pools[_poolId];
    pool.rewardToken.safeTransferFrom(msg.sender, address(this), _amount);
    
    emit RewardsDeposited(_poolId, _amount);
  }

  function setPoolRewardRate(uint256 _poolId, uint256 _newRate) external onlyOwner {
    if (_poolId >= poolCount) revert PoolNotFound();
    
    updatePool(_poolId);
    pools[_poolId].rewardRate = _newRate;
    
    emit PoolUpdated(_poolId, _newRate);
  }

  function setPoolActive(uint256 _poolId, bool _active) external onlyOwner {
    if (_poolId >= poolCount) revert PoolNotFound();
    pools[_poolId].isActive = _active;
  }

  function authorizeToken(address _token, bool _authorized) external onlyOwner {
    authorizedTokens[_token] = _authorized;
  }

  function setSovTreasury(address _newTreasury) external onlyOwner {
    sovTreasury = _newTreasury;
  }

  function pause() external onlyOwner {
    _pause();
  }

  function unpause() external onlyOwner {
    _unpause();
  }

  // View functions
  function pendingRewards(uint256 _poolId, address _user) external view returns (uint256) {
    PoolInfo memory pool = pools[_poolId];
    StakeInfo memory userStake = stakes[_poolId][_user];
    
    if (userStake.amount == 0) return 0;
    
    uint256 accRewardPerShare = pool.accRewardPerShare;
    
    if (block.timestamp > pool.lastRewardTime && pool.totalStaked > 0) {
      uint256 timeDiff = block.timestamp - pool.lastRewardTime;
      uint256 rewards = timeDiff * pool.rewardRate;
      accRewardPerShare += (rewards * PRECISION) / pool.totalStaked;
    }
    
    return (userStake.amount * accRewardPerShare / PRECISION) - userStake.rewardDebt;
  }

  function getUserPools(address _user) external view returns (uint256[] memory) {
    return userPools[_user];
  }

  function getPoolInfo(uint256 _poolId) external view returns (
    address stakingToken,
    address rewardToken,
    uint256 totalStaked,
    uint256 rewardRate,
    bool isActive
  ) {
    PoolInfo memory pool = pools[_poolId];
    return (
      address(pool.stakingToken),
      address(pool.rewardToken),
      pool.totalStaked,
      pool.rewardRate,
      pool.isActive
    );
  }

  function getUserStake(uint256 _poolId, address _user) external view returns (
    uint256 amount,
    uint256 stakedAt,
    uint256 lastClaimAt,
    uint256 pendingReward
  ) {
    StakeInfo memory userStake = stakes[_poolId][_user];
    return (
      userStake.amount,
      userStake.stakedAt,
      userStake.lastClaimAt,
      this.pendingRewards(_poolId, _user)
    );
  }
}
