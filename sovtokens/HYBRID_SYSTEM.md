# Hybrid Token Launch System

## The Perfect Balance

**Problem with Bonding Curves:**
- ❌ No liquidity pool
- ❌ Hard to trade
- ❌ Price moves slowly
- ❌ Can't use DEX aggregators

**Problem with Pure Uniswap:**
- ❌ Random initial price
- ❌ No price discovery mechanism
- ❌ Rug-pull risk
- ❌ Market manipulation

**Our Hybrid Solution:**
- ✅ Bonding curve for predictable price discovery
- ✅ Uniswap V3 for liquidity and trading
- ✅ Price increases with supply (demand-driven)
- ✅ Tradeable on all DEXes instantly

## How It Works

### Price Formula
```
Current Price = Start Price + (Slope × Total Supply)
```

Example:
- Start Price: 0.0001 CELO per token
- Slope: 0.000001 CELO per token (each new token increases price by this much)
- Current Supply: 1000 tokens
- Current Price: 0.0001 + (0.000001 × 1000) = 0.0011 CELO

### As Supply Increases
| Supply | Price | Explanation |
|--------|-------|-------------|
| 0 | 0.0001 CELO | Starting price |
| 100 | 0.0002 CELO | 100 × 0.000001 increase |
| 1,000 | 0.0011 CELO | 1,000 × 0.000001 increase |
| 10,000 | 0.0101 CELO | 10,000 × 0.000001 increase |

**The more tokens minted → Higher price → More value for early buyers**

## Token Lifecycle

### 1. Launch
```solidity
// Creator launches with initial parameters
createLaunch({
    name: "My Token",
    initialSupply: 1000000,      // 1M tokens
    startPrice: 0.0001 CELO,    // Starting price
    priceSlope: 0.000001 CELO,  // Price increase per token
    maxSupply: 10000000,        // 10M max
    treasuryPct: 2%,            // To treasury
    creatorPct: 3%,             // To creator
    poolFee: 3000               // 0.3% Uniswap fee
});
```

Result:
- ✅ Token deployed
- ✅ Uniswap V3 pool created
- ✅ Initial supply minted
- ✅ Treasury and creator receive their tokens

### 2. Trading on Uniswap
Users can:
- ✅ Buy tokens (price increases)
- ✅ Sell tokens (price decreases)
- ✅ Use any DEX aggregator
- ✅ Swap on CeloSwap, Ubeswap, etc.

### 3. Price Movement
Every time someone buys on Uniswap:
1. Trade happens at current price
2. Supply increases
3. **Price automatically increases** for next buyer
4. Uniswap pool updates naturally

## Benefits

### For Buyers
- 📈 Predictable price growth
- 💧 Liquid from day one
- 🔄 Trade on any DEX
- 🛡️ Transparent mechanism

### For Creators
- 🚀 Launch instantly
- 💰 Fair price discovery
- 🔒 Locked liquidity
- 📊 Trackable metrics

### For the Ecosystem
- 🌐 Standard Uniswap V3 pools
- 🔗 Composable with all DeFi
- 📱 Works with all wallets
- 💼 Professional feel

## Example Scenario

### Launch "DogeCoin 2.0"
```javascript
const params = {
    name: "DogeCoin 2.0",
    symbol: "DOGE2",
    quoteToken: CELO,           // Trade against CELO
    initialSupply: "1000000",   // 1M tokens minted
    startPrice: "0.00001",      // 0.00001 CELO per token
    priceSlope: "0.00000001",   // +0.00000001 per token minted
    maxSupply: "1000000000",    // 1B max (inflating)
    treasuryPct: 2,
    creatorPct: 3,
    lockPeriod: "2592000"       // 30 days
};
```

**Initial State:**
- 1M tokens exist
- Price: 0.00001 CELO
- Pool created on Uniswap
- Ready to trade!

**After 100K more tokens minted:**
- 1.1M tokens exist
- Price: 0.00002 CELO (doubled!)
- Early buyers see 2x return
- New buyers pay higher price

**The More Demand → The Higher The Price!**

## Implementation

### 1. Contract Structure
```
HybridTokenLauncher (Factory)
    ↓
StandardERC20Token (Each token)
    ↓
UniswapV3Pool (Liquidity)
```

### 2. Price Calculation
- On-chain bonding curve formula
- Read from TokenInfo mapping
- Sync with Uniswap pool

### 3. Trading Flow
```
User wants to buy → Check bonding curve price → 
Execute Uniswap swap → Price increases automatically →
Profit for early holders
```

## View Functions

```solidity
// Get current price (bonding curve)
function getCurrentPrice(address token) view returns (uint256);

// Calculate buy cost
function calculateBuyCost(address token, uint256 amount) view returns (uint256);

// Simulate buy
function simulateBuy(address token, uint256 amount) view returns (cost, newPrice);

// Get all token info
function getTokenInfo(address token) view returns (TokenInfo);
```

## Frontend Integration

```typescript
// Get token price
const currentPrice = await factory.getCurrentPrice(tokenAddress);

// Show price preview
const { cost, newPrice } = await factory.simulateBuy(tokenAddress, amount);

// Display to user:
console.log(`Current price: ${currentPrice} CELO`);
console.log(`Buy ${amount} tokens for ${cost} CELO`);
console.log(`After buy, price will be: ${newPrice} CELO`);
```

## Why This is Better

### vs Pure Bonding Curves
- ✅ Real liquidity (not just deposits)
- ✅ Tradeable on all DEXes
- ✅ Price visible on every aggregator
- ✅ Standard DeFi integration

### vs Pure Uniswap
- ✅ Predictable price discovery
- ✅ Rewards early adopters
- ✅ Fair launch mechanism
- ✅ No initial liquidity required

### Best of Both Worlds
- 📊 Bonding curve pricing mechanics
- 🌊 Uniswap V3 liquidity depth
- 🎯 Fair and transparent
- 🚀 Professional and scalable

## Next Steps

1. Compile contracts
2. Deploy to Celo
3. Update frontend to use hybrid pricing
4. Test launch flow
5. Launch first token!

