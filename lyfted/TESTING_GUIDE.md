# Testing Guide - Token Transfer Events

## Quick Test Checklist

- [ ] Run `npm run build` (✅ Already done)
- [ ] Open trading page in browser
- [ ] Open browser DevTools → Console
- [ ] Try buying 0.1 CELO
- [ ] Check for Transfer event in transaction
- [ ] Check if tokens appear in MetaMask

## Expected Console Logs

When entering a buy amount, you should see:

```
📊 Starting calculateTokensFromBaseAmount: { tokenAddress: "0x...", baseAmount: "0.1" }
📊 Bonding curve params: { 
  startPrice: "0.01", 
  slope: "0.001", 
  totalSupply: "0", 
  baseAmount: "0.1" 
}
📊 Converted values: { 
  startPriceEther: 0.01, 
  slopeEther: 0.001, 
  currentSupplyEther: 0, 
  baseAmountEther: 0.1 
}
📊 Quadratic equation params: { a: 0.0005, b: 0.01, c: -0.1 }
📊 Discriminant: 0.0003
📊 Calculated tokensReceived: 7.32233
✅ Calculation successful: { tokensReceived: "7.32233", newPrice: "0.017322", newSupply: 7.32233 }
```

## Transaction Success Indicators

### 1. Console Logs
Look for:
```
✅ Transaction confirmed: <hash>
🎉 Divvi referral tracking completed
```

### 2. Celoscan
Visit: `https://celoscan.io/tx/<YOUR_TX_HASH>`

Check:
- Transaction Status: ✅ Success
- Events Log tab → Look for:
  ```
  Transfer(from: 0x0000000000000000000000000000000000000000, 
           to: <YOUR_ADDRESS>, 
           value: <TOKEN_AMOUNT>)
  ```

### 3. MetaMask/Wallet
- Refresh your wallet
- New token should appear
- Balance should update

## Debugging

### If Transfer Event Missing

Check:
1. Transaction hash exists in console
2. Transaction shows as "Success" on Celoscan
3. Check "Internal Txns" tab for any failed calls

### If Preview Shows 0 Values

Check browser console for:
```
❌ Error calculating tokens from base amount: [error]
Error details: { message: "...", stack: "..." }
```

Common issues:
1. **Negative discriminant** - Amount too small
2. **Invalid calculation** - Token parameters mismatch
3. **Network issues** - Provider connection failed

## Manual Verification

To verify a token contract was deployed correctly:

```bash
cd /Users/olisehgenesis/Desktop/Code/Lyfted/sovtokens

# Verify all tokens
npx hardhat run scripts/verify-all-tokens-from-factory.js --network celoMainnet

# Or verify specific token
npx hardhat run scripts/verify-individual-token.js --network celoMainnet
# (Will prompt for token address)
```

## Next Steps After Testing

Once working:
1. Verify all token contracts on Celoscan
2. Add token logos to wallets
3. Document any issues for future reference

