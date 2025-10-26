# Bug Fix Summary - Lyfted Token Trading

## Critical Issue Fixed: No ERC20 Transfer Events

### Problem
When buying tokens:
- ✅ Transaction succeeded
- ❌ No ERC20 Transfer events emitted
- ❌ Tokens not showing in wallet
- ❌ Trading preview showing 0 amounts

### Root Cause

The transaction was being sent with corrupted calldata:

```typescript
// BEFORE (BROKEN):
const buyData = tokenContract.interface.encodeFunctionData('buy', [tokenAmount]);
const taggedData = divviService.appendReferralTagToData(buyData, userAddress);
// This appends extra data to calldata, making function selector invalid!

await this.sendTransactionWithDivvi(tokenAddress, taggedData, ethers.BigNumber.from(0));
```

**What happened:**
1. Calldata was encoded correctly with function selector `0x...`
2. Divvi service appended referral tag to the end
3. Function selector became invalid → contract couldn't recognize the function
4. `buy()` never executed → `_mint()` never called → No Transfer event

### Solution

Changed to direct contract calls:

```typescript
// AFTER (FIXED):
const tx = await tokenContract.buy(tokenAmount);
// Direct call, correct calldata, function executes properly
```

**Now:**
1. Contract receives valid function call
2. `buy()` executes successfully
3. `_mint()` is called → Transfer event emitted
4. Divvi referral tracked via tx hash (not calldata manipulation)

### Changes Made

**File:** `lyfted/src/lib/contractTransactions.ts`

1. `buyTokensWithBaseAmount()` - Line 478-491
   - Changed from `sendTransactionWithDivvi(..., buyData, ...)`
   - To: `await tokenContract.buy(tokenAmount)`
   - Divvi submission after transaction

2. `buyTokens()` - Line 588-601
   - Same fix applied
   
3. `sellTokens()` - Line 622-634
   - Same fix applied

4. Enhanced error handling in `calculateTokensFromBaseAmount()` - Line 704-801
   - Added comprehensive logging
   - Added slope = 0 handling (linear calculation)
   - Better error messages

## Token Verification Issue

### Problem
- Factory and Staking contracts are verified ✅
- Individual token contracts are NOT verified ❌

### Why

Each `createLaunch()` call deploys a NEW `SovBondingCurveToken` contract:

```solidity
// SovTokenFactory.sol
SovBondingCurveToken newToken = new SovBondingCurveToken(
    params.name,
    params.symbol,
    // ... 11 more parameters
);
tokenAddress = address(newToken);
```

**Each token gets a unique address and must be verified separately.**

### Solution

Created 2 scripts:

1. **`scripts/verify-individual-token.js`**
   - Verify a single token by address
   - Fetches constructor arguments from on-chain
   - Usage: `node scripts/verify-individual-token.js <address>`

2. **`scripts/verify-all-tokens-from-factory.js`**
   - Verify ALL tokens created by the factory
   - Automatically fetches all launch IDs
   - Gets each token address and verifies it
   - Usage: `node scripts/verify-all-tokens-from-factory.js`

## Trade Preview Issue

### Problem
Trade preview showing all zeros

### Root Cause
The calculation function was failing silently and returning `{ tokensReceived: '0', newPrice: '0' }`

### Solution
Added extensive logging and error handling in `calculateTokensFromBaseAmount()`:

- Logs all bonding curve parameters
- Logs converted values
- Handles slope = 0 (linear case)
- Better error messages
- Logs discriminant and calculation steps

**This will help debug why the preview isn't showing values.**

## Testing Steps

### 1. Test Token Purchase
```bash
# In browser console, check for:
1. No errors in console
2. Look for logs: "📊 Starting calculateTokensFromBaseAmount"
3. Look for: "✅ Calculation successful"
4. Check transfer events after transaction
```

### 2. Test Transfer Events
```bash
# After buying tokens, check:
1. Open transaction on celoscan
2. Look for "Transfer" events
3. Should see: Transfer(address(0), yourAddress, tokenAmount)
4. Check if tokens appear in MetaMask
```

### 3. Verify Token Contracts
```bash
# Verify all tokens:
cd sovtokens
npx hardhat run scripts/verify-all-tokens-from-factory.js --network celoMainnet

# Or verify single token:
npx hardhat run scripts/verify-individual-token.js --network celoMainnet
```

## Expected Behavior After Fix

### Buy Transaction
1. User enters amount (e.g., 0.1 CELO)
2. Trade preview shows tokens to receive (e.g., 7.3 tokens)
3. User clicks "Buy"
4. Transaction succeeds
5. **Transfer event emitted:** `Transfer(address(0), userAddress, 7300000000000000000)`
6. **Tokens show in wallet**

### Block Explorer
1. Visit transaction on celoscan.io
2. See Transfer event in logs
3. Tokens show as ERC20 transfer

### Wallet Integration
1. MetaMask detects ERC20 transfer
2. Token appears in asset list
3. Balance updates

## Files Modified

1. ✅ `lyfted/src/lib/contractTransactions.ts` - Fixed transaction sending
2. ✅ `sovtokens/CONTRACT_ANALYSIS.md` - Analysis document
3. ✅ `sovtokens/BUG_FIX_SUMMARY.md` - This document
4. ✅ `sovtokens/scripts/verify-individual-token.js` - New script
5. ✅ `sovtokens/scripts/verify-all-tokens-from-factory.js` - New script

## Next Steps

1. **Test the fix** - Try buying tokens and check for Transfer events
2. **Verify tokens** - Run verification scripts for launched tokens
3. **Monitor logs** - Check browser console for calculation logs
4. **Test wallet integration** - Ensure tokens appear in MetaMask

