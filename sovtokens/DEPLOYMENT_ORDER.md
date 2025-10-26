# SOV Token Launch - Deployment Order

## 📋 Required Deployment Sequence

### Prerequisites
- [ ] WBTC/base token already deployed (or use existing address)
- [ ] SOV Treasury wallet address ready
- [ ] Deployer wallet funded with sufficient gas

---

## 🚀 Step-by-Step Deployment

### Step 1: Deploy SovStaking Contract
```bash
# Deploy staking contract FIRST (no dependencies)
npx hardhat run scripts/deploy.js --network <network>
```
**Dependencies**: None  
**Constructor**: `sovTreasury` address only  
**Gas**: ~1.2M

### Step 2: Deploy SovTokenFactory
```bash
# Factory deployment (requires staking address from Step 1)
# This happens automatically in the same deploy script
```
**Dependencies**: SovStaking address from Step 1  
**Constructor**: `sovTreasury`, `sovStaking`, `baseRewardToken`  
**Gas**: ~2.8M

### Step 3: Create Token Launches (On-Demand)
```javascript
// Individual tokens created through factory
await factory.createLaunch({
  name: "Sovereign Bitcoin",
  symbol: "SOV-BTC", 
  baseToken: WBTC_ADDRESS,
  startPrice: ethers.parseEther("0.0005"),
  slope: ethers.parseEther("0.00001"),
  maxSupply: ethers.parseEther("1000000"),
  treasuryPct: 2,
  creatorPct: 3, 
  stakingRewardsPct: 1,
  liquidityLockPeriod: 30 * 24 * 3600,
  creator: CREATOR_ADDRESS,
  uncapped: false
});
```
**Dependencies**: Factory address from Step 2  
**Gas**: ~2.5M per token launch

---

## ⚠️ Critical Dependencies

```
SovStaking (INDEPENDENT)
    ↓
SovTokenFactory (needs SovStaking address)
    ↓  
SovBondingCurveToken (created by factory)
```

**❌ WRONG ORDER**:
```bash
# This will FAIL - factory needs staking address
1. Deploy Factory
2. Deploy Staking  ← Factory constructor will revert
```

**✅ CORRECT ORDER**:
```bash
1. Deploy SovStaking
2. Deploy SovTokenFactory (with staking address)
3. Create tokens via factory.createLaunch()
```

---

## 🔧 Environment Setup

### Required Environment Variables
```bash
# Set these before deployment
export SOV_TREASURY="0x53eaf4cd171842d8144e45211308e5d90b4b0088"
export BASE_TOKEN="0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599"  # WBTC
export PRIVATE_KEY="your-deployer-private-key"
export ETHERSCAN_API_KEY="your-etherscan-key"  # For verification
```

### Network Configuration
```javascript
// hardhat.config.js
networks: {
  mainnet: {
    url: process.env.MAINNET_URL,
    accounts: [process.env.PRIVATE_KEY],
    gasPrice: 20000000000, // 20 gwei
  }
}
```

---

## 📊 Gas Usage Summary

| Contract | Gas (Deploy) | Gas (Usage) |
|----------|-------------|-------------|
| SovStaking | ~1.2M | 150k (stake/unstake) |
| SovTokenFactory | ~2.8M | 2.5M (create launch) |
| SovBondingCurveToken | ~2.5M | 180k (buy/sell) |

**Total System Deployment**: ~4.0M gas  
**Per Token Launch**: ~2.5M gas  
**Trading Operations**: ~150-180k gas

---

## ✅ Post-Deployment Checklist

### Immediate Actions
- [ ] Save all deployed contract addresses
- [ ] Verify contracts on block explorer
- [ ] Test token creation with small amounts
- [ ] Verify fee distribution works correctly

### Integration Tasks  
- [ ] Update frontend with factory address
- [ ] Configure monitoring for launches
- [ ] Set up reward token funding for staking
- [ ] Create documentation for token creators

### Security Verification
- [ ] Confirm owner addresses are correct
- [ ] Test pause/unpause functionality
- [ ] Verify liquidity lock mechanisms
- [ ] Run full test suite against deployed contracts

---

## 🚨 Common Deployment Issues

**Constructor Reverts**: Check all addresses are valid (non-zero)  
**Gas Estimation Failures**: Ensure sufficient balance for deployment  
**Verification Failures**: Match exact compiler version and settings  
**Permission Errors**: Confirm deployer has required permissions
