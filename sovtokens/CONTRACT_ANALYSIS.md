# Contract Analysis - Lyfted Token Launcher

## Overview
The protocol consists of 3 main contracts:
1. **SovTokenFactory** - Creates new token launches
2. **SovBondingCurveToken** - Individual token contracts (dynamically created)
3. **SovStaking** - Staking rewards distribution

## ERC20 Token Transfer Events

### How ERC20 Transfers Work
The `SovBondingCurveToken` contract extends OpenZeppelin's `ERC20` contract. When tokens are minted:

```solidity
function buy(uint256 tokenAmount) external {
    // ...
    _mint(msg.sender, tokenAmount);  // Line 167
    // ...
}
```

**The `_mint` function from OpenZeppelin ERC20 automatically emits a Transfer event:**
```solidity
function _mint(address to, uint256 amount) internal {
    _totalSupply += amount;
    unchecked {
        _balances[to] += amount;
    }
    emit Transfer(address(0), to, amount); // This is automatic!
}
```

### Why You're NOT Seeing Transfer Events

The issue is that the transaction is being sent incorrectly. Looking at the previous code:

```typescript
// WRONG: This corrupts the calldata
const buyData = tokenContract.interface.encodeFunctionData('buy', [tokenAmount]);
const taggedData = divviService.appendReferralTagToData(buyData, userAddress);
```

When you append data to the transaction calldata, it makes the function selector invalid, so the contract doesn't recognize the function call, and the `buy` function never executes, meaning `_mint` is never called, so no Transfer event is emitted.

**Fix Applied:** Changed to direct contract calls:
```typescript
// CORRECT: Direct call
const tx = await tokenContract.buy(tokenAmount);
```

Now the function actually executes, `_mint` is called, and Transfer events are emitted.

## Contract Verification

### Current Status
- ✅ **SovStaking** - Verified
- ✅ **SovTokenFactory** - Verified  
- ❌ **Individual Token Contracts** - NOT Verified

### Why Individual Tokens Aren't Verified

Each time you call `createLaunch()` in the factory, it deploys a NEW `SovBondingCurveToken` contract:

```solidity
// In SovTokenFactory.sol line 93
SovBondingCurveToken newToken = new SovBondingCurveToken(
    // ... constructor parameters
);
tokenAddress = address(newToken);
```

**Problem:** Each token gets a unique address, and each needs to be verified separately on Celoscan/Etherscan.

**Solution:** You need to verify each token contract individually using its deployed address and constructor parameters.

## Missing Methods & Features

### 1. Individual Token Verification Script
**Status:** ❌ Missing  
**Needed:** Script to verify dynamically deployed token contracts

### 2. Batch Token Verification
**Status:** ❌ Missing  
**Needed:** Script to verify all tokens created by a specific creator

### 3. Token Metadata Verification
**Status:** ⚠️ Partial  
**Current:** Token info is stored on-chain  
**Missing:** Off-chain metadata (logo, description, social links)

### 4. Contract Upgrade/Reversal
**Status:** ❌ Missing  
**Issue:** If a creator makes a mistake, there's no way to reverse or upgrade

### 5. Emergency Pause by Owner
**Status:** ✅ Implemented  
Contract has `pause()` and `unpause()` functions for emergencies

### 6. View Functions
**Status:** ✅ Comprehensive  
- `getTokenInfo()` - Current price, supply, lock info
- `getUserStats()` - User trading history
- `getRecentTrades()` - Recent trading activity
- `getBondingCurveParams()` - Bonding curve parameters
- `simulateBuy()` / `simulateSell()` - Price calculations

### 7. Events Emitted
**Status:** ✅ Good coverage
- `Transfer(address from, address to, uint256 amount)` - ERC20 standard
- `Bought(address buyer, uint256 tokens, uint256 cost, uint256 newPrice)`
- `Sold(address seller, uint256 tokens, uint256 received, uint256 newPrice)`
- `FeesDistributed(uint256 treasury, uint256 creator, uint256 staking)`
- `LaunchCreated(uint256 launchId, address token, ...)`

## Contract Architecture

```
Factory Contract (Singleton)
    ↓
Creates → SovBondingCurveToken #1 (address A)
    ↓        SovBondingCurveToken #2 (address B)
    ↓        SovBondingCurveToken #3 (address C)
    ↓
    Each token contract must be verified separately!
```

## Recommendations

### Immediate Actions
1. ✅ **Fixed:** Buy transaction corruption issue
2. ⚠️ **Pending:** Create token verification script
3. ⚠️ **Pending:** Test Transfer events are being emitted

### Future Enhancements
1. Add ERC20 `transfer()` and `approve()` functionality check
2. Add token metadata URI support (IPFS)
3. Add batch operations for multiple token purchases
4. Add price impact calculations
5. Add slippage protection
6. Add liquidity pool integration

## Testing Checklist

- [ ] Transfer events emit on buy
- [ ] Transfer events emit on sell (burn)
- [ ] Token balance updates correctly
- [ ] Approval/transfer works for external wallets
- [ ] Events visible on block explorers
- [ ] Tokens show up in MetaMask/wallets
- [ ] Individual token contracts can be verified

