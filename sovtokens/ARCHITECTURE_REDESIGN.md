# Architecture Redesign - Simple Uniswap V3 Token Launcher

## Overview

**Old System:** Bonding curve tokens with complex math  
**New System:** Simple ERC20 tokens that immediately create Uniswap V3 pools

## Key Changes

### 1. Remove Bonding Curve
- ❌ No more `SovBondingCurveToken`
- ✅ Use standard `StandardERC20Token` (ERC20 with pause)

### 2. Immediate Uniswap V3 Integration
- Launch → Create ERC20 token
- Launch → Create Uniswap V3 pool at fixed price
- Pool is ready for trading immediately

### 3. Simplified Factory

```solidity
// OLD: Complex bonding curve params
struct LaunchParams {
    string name;
    string symbol;
    uint256 startPrice;
    uint256 slope;
    // ...
}

// NEW: Simple params
struct LaunchParams {
    string name;
    string symbol;
    address quoteToken;        // CELO or USDC
    uint256 initialSupply;     // How many tokens to mint
    uint256 initialPrice;      // Starting price in quote token
    uint24 poolFee;           // Uniswap fee tier (500, 3000, 10000)
    uint256 maxSupply;
    bool uncapped;
    uint8 treasuryPct;
    uint8 creatorPct;
    uint256 lockPeriod;
}
```

### 4. Workflow

```
1. User calls createLaunch(params)
   ↓
2. Deploy StandardERC20Token
   ↓
3. Mint initial supply:
   - X% to treasury
   - Y% to creator
   - Remaining held for liquidity
   ↓
4. Create Uniswap V3 pool (token/quoteToken)
   ↓
5. Initialize pool at initialPrice
   ↓
6. Pool is ready! Users can trade immediately
```

### 5. View Functions

```solidity
// Get all launches
function getAllLaunches() external view returns (LaunchInfo[] memory);

// Get creator's tokens
function getCreatorTokens(address creator) external view returns (...);

// Get pool info
function getPoolInfo(address token) external view returns (PoolInfo memory);

// Get token price from Uniswap
function getTokenPrice(address token) external view returns (uint256 price);

// Get trading stats
function getTradingStats(address token) external view returns (...);
```

## Uniswap V3 Integration

### CELO Contract Addresses

```javascript
const UNISWAP_V3_CELO = {
  factory: "0xAfE208a311B21f13EF87E33A90049fC17A7acDEc",
  swapRouter02: "0x5615CDAb10dc425a742d643d949a7F474C01abc4",
  nonfungiblePositionManager: "0x3d79EdAaBC0EaB6F08ED885C05Fc0B014290D95A",
  quoterV2: "0x82825d0554fA07f7FC52Ab63c961F330fdEFa8E8"
};
```

### Pool Fees
- **500** = 0.05% (for stable pairs like USDC/USDT)
- **3000** = 0.3% (standard for most pairs)
- **10000** = 1% (for exotic/volatile pairs)

### Price Calculation

```solidity
// Convert human-readable price to sqrtPriceX96
function calculateSqrtPriceX96(uint256 price) pure returns (uint160) {
    // price = quoteToken per token (18 decimals)
    // sqrtPrice = sqrt(price / 10^18) * 2^96
}
```

## Token Lifecycle

### Phase 1: Launch
1. Creator calls `createLaunch()`
2. Token deployed with initial supply
3. Uniswap pool created
4. Pool initialized at `initialPrice`

### Phase 2: Liquidity Lock
- Initial liquidity locked for `lockPeriod` (e.g., 30 days)
- Only creator can add/remove liquidity during lock
- Users can trade normally

### Phase 3: Unlocked
- Anyone can add/remove liquidity
- Standard Uniswap V3 behavior

## Benefits

### For Users
- ✅ Simple: No bonding curve math
- ✅ Transparent: Price on Uniswap
- ✅ Liquid: Trade immediately
- ✅ Standard: Works with any DEX aggregator

### For Creators
- ✅ Fast: Launch in one transaction
- ✅ Flexible: Set your own price
- ✅ Control: Own the token contract
- ✅ Fair: Standard ERC20 everyone understands

### For Developers
- ✅ Simple: Standard Uniswap integration
- ✅ Composable: Works with all DeFi
- ✅ Scalable: No custom AMM code
- ✅ Battle-tested: Uniswap V3

## Migration Path

### Option 1: Dual Launch
- Keep old bonding curve contracts
- Add new Uniswap launcher
- Users choose which to use

### Option 2: Replace
- Deploy new factory
- Migrate existing tokens to Uniswap pools
- Archive old contracts

## Implementation Priority

1. ✅ **StandardERC20Token** - Basic token contract
2. ✅ **UniswapV3TokenLauncher** - Factory contract
3. ⏳ Add liquidity function
4. ⏳ View functions for pool info
5. ⏳ Frontend integration
6. ⏳ Migration tools

## Example Usage

```solidity
// Launch parameters
LaunchParams memory params = LaunchParams({
    name: "My Token",
    symbol: "MTK",
    quoteToken: 0x471ece3750da237f93b8e339c536989b8978a438, // CELO
    initialSupply: 1000000e18, // 1M tokens
    initialPrice: 0.001e18,    // 0.001 CELO per token
    poolFee: 3000,            // 0.3% fee
    maxSupply: 10000000e18,   // 10M max
    uncapped: false,
    treasuryPct: 2,
    creatorPct: 3,
    lockPeriod: 30 days,
    creator: msg.sender
});

// Launch
(address token, address pool) = factory.createLaunch(params);

// Token is now trading on Uniswap at 0.001 CELO per token!
```

## Next Steps

1. Compile contracts
2. Deploy to Celo
3. Update frontend
4. Test launch flow
5. Add liquidity management UI
6. Deploy to production

