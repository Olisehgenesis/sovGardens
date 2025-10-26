// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

interface ISovStaking {
  function createPool(address stakingToken, address rewardToken, uint256 rewardRate) external returns (uint256);
  function poolCount() external view returns (uint256);
  function authorizeToken(address token, bool authorized) external;
  function updatePoolStakingToken(uint256 poolId, address stakingToken) external;
  function depositRewards(uint256 poolId, uint256 amount) external;
  function stake(uint256 poolId, uint256 amount) external;
  function unstake(uint256 poolId, uint256 amount) external;
  function claimRewards(uint256 poolId) external;
  function pendingRewards(uint256 poolId, address user) external view returns (uint256);
  function getUserStake(uint256 poolId, address user) external view returns (uint256, uint256, uint256, uint256);
  function getPoolInfo(uint256 poolId) external view returns (address, address, uint256, uint256, bool);
}
