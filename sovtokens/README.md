# SOV Token Launch System

A comprehensive bonding curve token launch platform for SOV ecosystem tokens with built-in fee distribution, liquidity management, and governance features.

## 🏗️ Architecture

### Core Components

1. **SovTokenFactory** - Creates and manages token launches
2. **SovBondingCurveToken** - ERC20 tokens with bonding curve pricing
3. **Fee Distribution** - Automatic routing to treasury, creator, and staking
4. **Liquidity Lock** - Anti-rug protection with timelock mechanisms

## 📊 Bonding Curve Simulation

### Linear Pricing Model
```
price(supply) = start_price + slope × supply
cost_to_mint(n) = start_price × n + 0.5 × slope × ((supply + n)² - supply²)
```

### Example: SOV-BTC Launch
- **Start Price**: 0.0005 WBTC per token  
- **Slope**: 0.00001 WBTC increase per token
- **Max Supply**: 1,000,000 tokens
- **Fee Distribution**: 2% Treasury, 3% Creator, 95% Liquidity

| Supply | Price (WBTC) | Cost for 1000 tokens | Treasury Fee | Creator Fee |
|--------|--------------|---------------------|--------------|-------------|
| 0      | 0.0005       | 5.5000              | 0.11         | 0.165       |
| 10,000 | 0.1005       | 105.500             | 2.11         | 3.165       |
| 50,000 | 0.5005       | 525.500             | 10.51        | 15.765      |
| 100,000| 1.0005       | 1,050.500           | 21.01        | 31.515      |
| 500,000| 5.0005       | 5,250.500           | 105.01       | 157.515     |
| 1,000,000| 10.0005    | 10,500.500          | 210.01       | 315.015     |

## 🚀 Usage Examples

### Creating a Token Launch

```javascript
const launchParams = {
  name: "Sovereign Bitcoin",
  symbol: "SOV-BTC", 
  baseToken: "0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599", // WBTC
  startPrice: ethers.parseEther("0.0005"),
  slope: ethers.parseEther("0.00001"),
  maxSupply: ethers.parseEther("1000000"),
  treasuryPct: 2,
  creatorPct: 3,
  stakingRewardsPct: 0,
  liquidityLockPeriod: 30 * 24 * 3600, // 30 days
  creator: "0x...", 
  uncapped: false
};

const tx = await factory.createLaunch(launchParams);
```

### Buying Tokens

```javascript
// Calculate cost for 1000 tokens
const cost = await token.calculateBuyCost(ethers.parseEther("1000"), await token.totalSupply());

// Approve base token
await baseToken.approve(token.address, cost);

// Execute buy
await token.buy(ethers.parseEther("1000"));
```

### Selling Tokens

```javascript
// Calculate payout for 500 tokens
const payout = await token.calculateSellPayout(ethers.parseEther("500"), await token.totalSupply());

// Execute sell
await token.sell(ethers.parseEther("500"));
```

## 🔒 Security Features

### Liquidity Protection
- **Minimum Lock**: 24 hours (recommended 30 days)
- **Progressive Unlock**: Creator can unlock after lock period
- **Anti-Rug**: Liquidity locked automatically on first purchase

### Access Controls
- **Pausable**: Owner can pause trading in emergencies
- **Timelock**: Admin functions use timelock for transparency
- **Role-Based**: Creator and SOV governance have different permissions

### Fee Validation
- **Maximum Fees**: Combined fees cannot exceed 10%
- **Transparent Distribution**: All fee routing on-chain
- **Immutable Parameters**: Core economics locked at launch

## 🧪 Testing

Run the comprehensive test suite:

```bash
npx hardhat test
```

### Key Test Coverage
- Bonding curve mathematics
- Fee distribution accuracy  
- Liquidity lock mechanisms
- Access control permissions
- Edge cases and failures

## 🚀 Deployment

1. **Configure Environment**
```bash
export SOV_TREASURY="0x53eaf4cd171842d8144e45211308e5d90b4b0088"
export SOV_STAKING="0x0000000000000000000000000000000000000000"  
export BASE_TOKEN="0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599"  # WBTC
```

2. **Deploy Factory**
```bash
npx hardhat run scripts/deploy.js --network mainnet
```

3. **Verify Contracts**
```bash
npx hardhat verify <FACTORY_ADDRESS> <SOV_TREASURY> <SOV_STAKING>
```

## 📋 ABI Snippets

### Factory Functions
```javascript
// Create new token launch
createLaunch(LaunchParams calldata params) returns (address)

// Get launch information  
getLaunchInfo(uint256 launchId) returns (address, bool, uint256, uint256, uint256)
```

### Token Functions
```javascript  
// Buy tokens with bonding curve
buy(uint256 tokenAmount)

// Sell tokens back to curve
sell(uint256 tokenAmount)

// View current price
getCurrentPrice() returns (uint256)

// Simulate transactions
simulateBuy(uint256 amount) returns (uint256 cost, uint256 newPrice)
simulateSell(uint256 amount) returns (uint256 payout, uint256 newPrice)
```

## 🏛️ Governance Integration

### SOV DAO Controls
- **Treasury Address**: Can be updated by factory owner
- **Staking Address**: Configurable for reward distribution
- **Emergency Pause**: SOV governance can pause problematic launches

### Creator Controls
- **Trading Toggle**: Enable/disable trading
- **Liquidity Unlock**: Withdraw locked liquidity after timelock
- **Ownership Transfer**: Standard OpenZeppelin Ownable

## ⚡ Gas Optimization

### Efficient Operations
- **Buy/Sell**: ~150-200k gas per transaction
- **Token Creation**: ~2.5M gas for full deployment
- **Fee Distribution**: Batched in single transaction

### Cost Analysis
- **Factory Deployment**: ~3M gas
- **Token Launch**: ~2.5M gas  
- **Trading Operations**: ~150-200k gas each

## 📞 Support

For deployment assistance, technical questions, or platform integration:
- **Documentation**: https://plena.finance/docs
- **Technical Issues**: Create GitHub issue
- **Integration Support**: Contact Plena Finance team
