import { ethers } from 'ethers';
import { CONTRACTS } from '@/contracts/address';
import sovTokenFactoryABI from '@/abis/sovTokenFactoryABI.json';
import SovBondingCurveTokenABI from '@/abis/SovBondingCurveTokenABI.json';
import ERC20ABI from '@/abis/ERC20ABI.json';
import { CELO_MAINNET_CONFIG, CELO_TESTNET_CONFIG } from '@/lib/config';
import { getDivviService } from '@/lib/divviService';

export interface LaunchParams {
  name: string;
  symbol: string;
  baseToken: string;
  startPrice: string;
  slope: string;
  maxSupply: string;
  treasuryPct: number;
  creatorPct: number;
  stakingRewardsPct: number;
  stakingPoolId: number;
  liquidityLockPeriod: number;
  creator: string;
  uncapped: boolean;
}

export interface TokenData {
  address: string;
  name: string;
  symbol: string;
  creator: string;
  currentPrice: number;
  totalSupply: number;
  maxSupply: number;
  liquidityLocked: number;
  unlockTime: number;
  isActive: boolean;
  baseToken: string;
}

export interface TradeResult {
  success: boolean;
  hash?: string;
  error?: string;
}

export class ContractTransactionService {
  private provider: ethers.providers.JsonRpcProvider;
  private signer?: ethers.Signer;
  private factoryContract?: ethers.Contract;
  private isMainnet: boolean;
  private contractAddresses: typeof CONTRACTS.MAINNET | typeof CONTRACTS.TESTNET;

  constructor(isMainnet: boolean = false) {
    this.isMainnet = isMainnet;
    this.contractAddresses = isMainnet ? CONTRACTS.MAINNET : CONTRACTS.TESTNET;
    
    const config = isMainnet ? CELO_MAINNET_CONFIG : CELO_TESTNET_CONFIG;
    this.provider = new ethers.providers.JsonRpcProvider(config.rpcUrl);
    
    this.initializeContracts();
  }

  private initializeContracts() {
    try {
      // Initialize factory contract
      const factoryAddress = this.contractAddresses.FACTORY;
        
      this.factoryContract = new ethers.Contract(
        factoryAddress,
        sovTokenFactoryABI,
        this.provider
      );
    } catch (error) {
      console.error('Failed to initialize contracts:', error);
    }
  }

  async connectWallet(): Promise<boolean> {
    if (!window.ethereum) {
      throw new Error('MetaMask is not installed');
    }

    const provider = new ethers.providers.Web3Provider(window.ethereum);
    await provider.send('eth_requestAccounts', []);
    
    this.signer = provider.getSigner();
    
    // Reinitialize contracts with signer
    if (this.signer) {
      const factoryAddress = this.contractAddresses.FACTORY;
        
      this.factoryContract = new ethers.Contract(
        factoryAddress,
        sovTokenFactoryABI,
        this.signer
      );
    }
    
    return true;
  }

  async validateNetwork(): Promise<boolean> {
    const targetChainId = this.isMainnet ? CELO_MAINNET_CONFIG.chainId : CELO_TESTNET_CONFIG.chainId;
    const network = await this.provider.getNetwork();
    return network.chainId === targetChainId;
  }

  async switchNetwork(): Promise<void> {
    if (!window.ethereum) throw new Error('MetaMask not found');
    
    const config = this.isMainnet ? CELO_MAINNET_CONFIG : CELO_TESTNET_CONFIG;
    const chainIdHex = `0x${config.chainId.toString(16)}`;
    
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: chainIdHex }],
      });
    } catch (error: any) {
      if (error.code === 4902) {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: chainIdHex,
            chainName: config.name,
            nativeCurrency: {
              name: config.ticker,
              symbol: config.ticker,
              decimals: config.decimals,
            },
            rpcUrls: [config.rpcUrl],
            blockExplorerUrls: [config.explorerUrl],
          }],
        });
      } else {
        throw error;
      }
    }
  }

  async createLaunch(params: LaunchParams): Promise<TradeResult> {
    if (!this.signer || !this.factoryContract) {
      throw new Error('Wallet not connected');
    }

    try {
      if (!await this.validateNetwork()) {
        await this.switchNetwork();
      }

      const launchParams = {
        name: params.name,
        symbol: params.symbol,
        baseToken: params.baseToken,
        startPrice: ethers.utils.parseEther(params.startPrice),
        slope: ethers.utils.parseEther(params.slope),
        maxSupply: params.uncapped ? 0 : ethers.utils.parseEther(params.maxSupply),
        treasuryPct: params.treasuryPct,
        creatorPct: params.creatorPct,
        stakingRewardsPct: params.stakingRewardsPct,
        stakingPoolId: params.stakingPoolId,
        liquidityLockPeriod: params.liquidityLockPeriod,
        creator: params.creator,
        uncapped: params.uncapped
      };

      console.log('🚀 Creating token launch with Divvi tracking');
      
      // Encode the createLaunch function call
      const createLaunchData = this.factoryContract.interface.encodeFunctionData('createLaunch', [launchParams]);
      
      // Use the new async transaction method with Divvi tracking
      return await this.sendTransactionWithDivvi(
        this.factoryContract.address,
        createLaunchData,
        ethers.BigNumber.from(0) // No ETH value
      );
    } catch (error: any) {
      console.error('Create launch error:', error);
      return { success: false, error: error.message };
    }
  }

  async getAllLaunches(): Promise<TokenData[]> {
    if (!this.factoryContract) throw new Error('Contracts not initialized');

    try {
      console.log('Fetching launch count...');
      const launchCount = await this.factoryContract.launchCount();
      console.log('Launch count:', launchCount.toString());
      
      const launches: TokenData[] = [];

      for (let i = 1; i <= launchCount; i++) {
        try {
          console.log(`Fetching launch ${i}...`);
          const launchInfo = await this.factoryContract.getLaunchInfo(i);
          const [tokenAddress, isActive, totalSupply, currentPrice] = launchInfo;
          
          console.log(`Launch ${i} info:`, {
            tokenAddress,
            isActive,
            totalSupply: totalSupply.toString(),
            currentPrice: currentPrice.toString()
          });

          if (tokenAddress !== ethers.constants.AddressZero) {
            const tokenContract = new ethers.Contract(tokenAddress, SovBondingCurveTokenABI, this.provider);
            
            console.log(`Getting token details for ${tokenAddress}...`);
            const [name, symbol, tokenInfo] = await Promise.all([
              tokenContract.name(),
              tokenContract.symbol(),
              tokenContract.getTokenInfo()
            ]);
            
            console.log('Token details:', { name, symbol, tokenInfo });

            // Get creator from contract
            let creator = '';
            try {
              creator = await tokenContract.creator();
            } catch (error) {
              console.warn('Could not fetch creator for token:', tokenAddress);
            }

            // Get base token
            let baseToken = '';
            try {
              baseToken = await tokenContract.baseToken();
            } catch (error) {
              console.warn('Could not fetch base token for token:', tokenAddress, error);
            }
            
            const tokenData: TokenData = {
              address: tokenAddress,
              name,
              symbol,
              creator,
              currentPrice: parseFloat(ethers.utils.formatEther(currentPrice)),
              totalSupply: parseFloat(ethers.utils.formatEther(totalSupply)),
              maxSupply: parseFloat(ethers.utils.formatEther(tokenInfo.maxSupply_)),
              liquidityLocked: parseFloat(ethers.utils.formatEther(tokenInfo.liquidityLocked)),
              unlockTime: tokenInfo.unlockTime.toNumber(),
              isActive: isActive && tokenInfo.trading,
              baseToken
            };
            
            console.log('Processed token data:', tokenData);
            launches.push(tokenData);
          }
        } catch (error) {
          console.error(`Error fetching launch ${i}:`, error);
        }
      }

      console.log('All processed launches:', launches);
      return launches;
    } catch (error) {
      console.error('Error fetching launches:', error);
      return [];
    }
  }

  async getTokenInfo(tokenAddress: string): Promise<TokenData | null> {
    try {
      const tokenContract = new ethers.Contract(tokenAddress, SovBondingCurveTokenABI, this.provider);
      
      const [name, symbol, baseToken, creator, tokenInfo] = await Promise.all([
        tokenContract.name(),
        tokenContract.symbol(),
        tokenContract.baseToken ? tokenContract.baseToken() : Promise.resolve(''),
        tokenContract.creator(),
        tokenContract.getTokenInfo()
      ]);

      return {
        address: tokenAddress,
        name,
        symbol,
        creator,
        currentPrice: parseFloat(ethers.utils.formatEther(tokenInfo.currentPrice)),
        totalSupply: parseFloat(ethers.utils.formatEther(tokenInfo.totalSupply_)),
        maxSupply: parseFloat(ethers.utils.formatEther(tokenInfo.maxSupply_)),
        liquidityLocked: parseFloat(ethers.utils.formatEther(tokenInfo.liquidityLocked)),
        unlockTime: tokenInfo.unlockTime.toNumber(),
        isActive: tokenInfo.trading,
        baseToken
      };
    } catch (error) {
      console.error('Error fetching token info:', error);
      return null;
    }
  }

  async sendTransactionWithDivvi(
    to: string,
    data: string,
    value: ethers.BigNumber = ethers.BigNumber.from(0),
    gasLimit?: ethers.BigNumber
  ): Promise<TradeResult> {
    if (!this.signer) throw new Error('Wallet not connected');

    try {
      if (!await this.validateNetwork()) {
        await this.switchNetwork();
      }

      const userAddress = await this.signer.getAddress();
      const divviService = getDivviService(this.isMainnet);
      
      // Append Divvi referral tag to transaction data
      const taggedData = divviService.appendReferralTagToData(data, userAddress);
      
      console.log('🚀 Sending transaction with Divvi tracking:', {
        to,
        userAddress,
        value: ethers.utils.formatEther(value),
        dataLength: data.length,
        taggedDataLength: taggedData.length,
        gasLimit: gasLimit?.toString()
      });

      // Estimate gas if not provided
      let finalGasLimit = gasLimit;
      if (!finalGasLimit) {
        try {
          const gasEstimate = await this.provider.estimateGas({
            to,
            data: taggedData,
            value,
            from: userAddress
          });
          finalGasLimit = gasEstimate.mul(120).div(100); // 20% buffer
          console.log('⛽ Gas estimated:', gasEstimate.toString(), 'Gas limit:', finalGasLimit.toString());
        } catch (error) {
          console.warn('⚠️ Gas estimation failed, using default:', error);
          finalGasLimit = ethers.BigNumber.from(500000); // Default gas limit
        }
      }

      // Send the transaction
      const tx = await this.signer.sendTransaction({
        to,
        data: taggedData,
        value,
        gasLimit: finalGasLimit
      });

      console.log('⏳ Transaction sent, waiting for confirmation:', tx.hash);
      const receipt = await tx.wait();
      console.log('✅ Transaction confirmed:', receipt.transactionHash);

      // Submit referral to Divvi
      const referralSubmitted = await divviService.submitReferral(receipt.transactionHash);
      if (referralSubmitted) {
        console.log('🎉 Divvi referral tracking completed');
      } else {
        console.warn('⚠️ Divvi referral tracking failed, but transaction succeeded');
      }

      return { success: true, hash: receipt.transactionHash };
    } catch (error: any) {
      console.error('❌ Transaction with Divvi tracking failed:', error);
      return { success: false, error: error.message };
    }
  }

  async buyTokensWithBaseAmount(tokenAddress: string, baseAmount: string): Promise<TradeResult> {
    console.log('🚀 buyTokensWithBaseAmount called with:', { tokenAddress, baseAmount });
    
    if (!this.signer) throw new Error('Wallet not connected');

    try {
      if (!await this.validateNetwork()) {
        await this.switchNetwork();
      }

      const tokenContract = new ethers.Contract(tokenAddress, SovBondingCurveTokenABI, this.signer);
      
      // Check if trading is enabled
      const tradingEnabled = await tokenContract.tradingEnabled();
      if (!tradingEnabled) {
        throw new Error('Trading is not enabled for this token');
      }
      
      const baseTokenAddress = await tokenContract.baseToken();
      const baseTokenContract = new ethers.Contract(baseTokenAddress, ERC20ABI, this.signer);
      
      // Get user balance first
      const userAddress = await this.signer.getAddress();
      const baseAmountWei = ethers.utils.parseEther(baseAmount);
      const [allowance, balance] = await Promise.all([
        baseTokenContract.allowance(userAddress, tokenAddress),
        baseTokenContract.balanceOf(userAddress)
      ]);
      
      console.log('🔍 Initial Balance Check:', {
        userAddress,
        balance: ethers.utils.formatEther(balance),
        baseAmountWei: ethers.utils.formatEther(baseAmountWei),
        baseAmount,
        hasEnoughBalance: balance.gte(baseAmountWei)
      });
      
      // IMPORTANT: Check if calculation returned 0 BEFORE proceeding
      console.log('🔍 About to calculate tokens from base amount:', {
        tokenAddress,
        baseAmount,
        userBalance: ethers.utils.formatEther(balance)
      });
      
      // Check if user has enough balance
      if (balance.lt(baseAmountWei)) {
        let baseTokenSymbol = 'base token';
        try {
          const baseTokenSymbolResult = await baseTokenContract.symbol();
          baseTokenSymbol = baseTokenSymbolResult;
        } catch (error) {
          console.warn('Could not fetch base token symbol:', error);
        }
        
        throw new Error(`Insufficient ${baseTokenSymbol} balance. You have ${ethers.utils.formatEther(balance)} but need ${baseAmount}`);
      }

      // Calculate tokens using contract's exact calculation with safety buffer
      console.log('🔄 Calling calculateTokensFromBaseAmountWithBuffer...');
      const tokenCalculation = await this.calculateTokensFromBaseAmountWithBuffer(tokenAddress, baseAmount, balance);
      
      console.log('📊 Buy Calculation with Buffer Result:', {
        baseAmount,
        tokensToReceive: tokenCalculation.tokensReceived,
        actualCost: tokenCalculation.actualCost,
        bufferUsed: tokenCalculation.bufferUsed,
        newPrice: tokenCalculation.newPrice,
        tokensReceivedIsZero: parseFloat(tokenCalculation.tokensReceived) === 0
      });
      
      // CRITICAL: Check if tokensReceived is 0 and throw error if so
      if (parseFloat(tokenCalculation.tokensReceived) === 0) {
        throw new Error('Token calculation returned 0 tokens. Cannot proceed with buy. Check bonding curve parameters and console for details.');
      }
      
      const tokenAmount = ethers.utils.parseEther(tokenCalculation.tokensReceived);
      console.log('💰 Parsed token amount:', ethers.utils.formatEther(tokenAmount));

      // Verify the contract's actual cost
      const actualCost = await tokenContract.calculateBuyCost(tokenAmount, await tokenContract.totalSupply());
      console.log('💰 Contract Verification:', {
        calculatedCost: ethers.utils.formatEther(actualCost),
        userBalance: ethers.utils.formatEther(balance),
        hasEnoughBalance: balance.gte(actualCost)
      });

      // Final safety check - ensure we have enough balance for the actual cost
      if (balance.lt(actualCost)) {
        let baseTokenSymbol = 'base token';
        try {
          const baseTokenSymbolResult = await baseTokenContract.symbol();
          baseTokenSymbol = baseTokenSymbolResult;
        } catch (error) {
          console.warn('Could not fetch base token symbol:', error);
        }
        
        throw new Error(`Insufficient ${baseTokenSymbol} balance for actual cost. You have ${ethers.utils.formatEther(balance)} but need ${ethers.utils.formatEther(actualCost)}. Try reducing your amount slightly.`);
      }
      
      // Check and handle approval
      if (allowance.lt(actualCost)) {
        // Approve with 20% buffer to account for any calculation differences
        const approvalAmount = actualCost.mul(120).div(100);
        console.log('📝 Approving base token for amount:', ethers.utils.formatEther(approvalAmount));
        const approveTx = await baseTokenContract.approve(tokenAddress, approvalAmount);
        console.log('⏳ Waiting for approval transaction...');
        const approveReceipt = await approveTx.wait();
        console.log('✅ Approval confirmed:', approveReceipt.transactionHash);
      } else {
        console.log('✅ Sufficient allowance already exists');
      }

      // Final balance check right before transaction
      const finalBalance = await baseTokenContract.balanceOf(userAddress);
      console.log('💰 Final Pre-Transaction Check:', {
        balance: ethers.utils.formatEther(finalBalance),
        actualCost: ethers.utils.formatEther(actualCost),
        hasEnoughBalance: finalBalance.gte(actualCost)
      });
      
      if (finalBalance.lt(actualCost)) {
        console.error('❌ FINAL BALANCE CHECK FAILED');
        throw new Error(`Balance insufficient at transaction time. You have ${ethers.utils.formatEther(finalBalance)} but need ${ethers.utils.formatEther(actualCost)}`);
      }
      
      console.log('✅ All checks passed - Executing buy transaction');

      // Call buy function directly on the contract
      const tx = await tokenContract.buy(tokenAmount);
      console.log('⏳ Transaction sent, waiting for confirmation:', tx.hash);
      const receipt = await tx.wait();
      console.log('✅ Transaction confirmed:', receipt.transactionHash);
      
      // Submit referral to Divvi after the transaction
      const divviService = getDivviService(this.isMainnet);
      const referralSubmitted = await divviService.submitReferral(receipt.transactionHash);
      if (referralSubmitted) {
        console.log('🎉 Divvi referral tracking completed');
      }
      
      return { success: true, hash: receipt.transactionHash };
    } catch (error: any) {
      console.error('Buy tokens with base amount error:', error);
      return { success: false, error: error.message };
    }
  }

  async buyTokens(tokenAddress: string, amount: string): Promise<TradeResult> {
    if (!this.signer) throw new Error('Wallet not connected');

    try {
      if (!await this.validateNetwork()) {
        await this.switchNetwork();
      }

      const tokenContract = new ethers.Contract(tokenAddress, SovBondingCurveTokenABI, this.signer);
      
      // Check if trading is enabled
      const tradingEnabled = await tokenContract.tradingEnabled();
      if (!tradingEnabled) {
        throw new Error('Trading is not enabled for this token');
      }
      
      const baseTokenAddress = await tokenContract.baseToken();
      const baseTokenContract = new ethers.Contract(baseTokenAddress, ERC20ABI, this.signer);
      
      const tokenAmount = ethers.utils.parseEther(amount);
      const totalSupply = await tokenContract.totalSupply();
      const cost = await tokenContract.calculateBuyCost(tokenAmount, totalSupply);
      
      console.log('📊 Trade Details:', {
        tokenAmount: ethers.utils.formatEther(tokenAmount),
        totalSupply: ethers.utils.formatEther(totalSupply),
        cost: ethers.utils.formatEther(cost),
        tradingEnabled
      });

      // Check user balance and approval
      const userAddress = await this.signer.getAddress();
      const [allowance, balance] = await Promise.all([
        baseTokenContract.allowance(userAddress, tokenAddress),
        baseTokenContract.balanceOf(userAddress)
      ]);
      
      console.log('🔍 Balance & Approval Check:', {
        userAddress,
        tokenAddress,
        balance: ethers.utils.formatEther(balance),
        allowance: ethers.utils.formatEther(allowance),
        cost: ethers.utils.formatEther(cost),
        needsApproval: allowance.lt(cost),
        hasEnoughBalance: balance.gte(cost)
      });
      
      // Check if user has enough balance
      if (balance.lt(cost)) {
        // Get base token symbol for better error message
        let baseTokenSymbol = 'base token';
        try {
          const baseTokenSymbolResult = await baseTokenContract.symbol();
          baseTokenSymbol = baseTokenSymbolResult;
        } catch (error) {
          console.warn('Could not fetch base token symbol:', error);
        }
        
        throw new Error(`Insufficient ${baseTokenSymbol} balance. You have ${ethers.utils.formatEther(balance)} but need ${ethers.utils.formatEther(cost)}`);
      }
      
      // Final balance check before approval
      const finalBalance = await baseTokenContract.balanceOf(userAddress);
      if (finalBalance.lt(cost)) {
        let baseTokenSymbol = 'base token';
        try {
          const baseTokenSymbolResult = await baseTokenContract.symbol();
          baseTokenSymbol = baseTokenSymbolResult;
        } catch (error) {
          console.warn('Could not fetch base token symbol:', error);
        }
        
        throw new Error(`Balance insufficient at transaction time. You have ${ethers.utils.formatEther(finalBalance)} ${baseTokenSymbol} but need ${ethers.utils.formatEther(cost)} ${baseTokenSymbol}`);
      }
      
      if (allowance.lt(cost)) {
        // Approve with 20% buffer to account for any calculation differences
        const approvalAmount = cost.mul(120).div(100);
        console.log('📝 Approving base token for amount:', ethers.utils.formatEther(approvalAmount));
        const approveTx = await baseTokenContract.approve(tokenAddress, approvalAmount);
        console.log('⏳ Waiting for approval transaction...');
        const approveReceipt = await approveTx.wait();
        console.log('✅ Approval confirmed:', approveReceipt.transactionHash);
      } else {
        console.log('✅ Sufficient allowance already exists');
      }

      // Execute buy
      console.log('🛒 Executing buy transaction for amount:', ethers.utils.formatEther(tokenAmount));
      
      // Call buy function directly on the contract
      const tx = await tokenContract.buy(tokenAmount);
      console.log('⏳ Transaction sent, waiting for confirmation:', tx.hash);
      const receipt = await tx.wait();
      console.log('✅ Transaction confirmed:', receipt.transactionHash);
      
      // Submit referral to Divvi after the transaction
      const divviService = getDivviService(this.isMainnet);
      const referralSubmitted = await divviService.submitReferral(receipt.transactionHash);
      if (referralSubmitted) {
        console.log('🎉 Divvi referral tracking completed');
      }
      
      return { success: true, hash: receipt.transactionHash };
    } catch (error: any) {
      console.error('Buy tokens error:', error);
      return { success: false, error: error.message };
    }
  }

  async sellTokens(tokenAddress: string, amount: string): Promise<TradeResult> {
    if (!this.signer) throw new Error('Wallet not connected');

    try {
      if (!await this.validateNetwork()) {
        await this.switchNetwork();
      }

      const tokenContract = new ethers.Contract(tokenAddress, SovBondingCurveTokenABI, this.signer);
      const tokenAmount = ethers.utils.parseEther(amount);

      console.log('🛒 Executing sell transaction for amount:', ethers.utils.formatEther(tokenAmount));
      
      // Call sell function directly on the contract
      const tx = await tokenContract.sell(tokenAmount);
      console.log('⏳ Transaction sent, waiting for confirmation:', tx.hash);
      const receipt = await tx.wait();
      console.log('✅ Transaction confirmed:', receipt.transactionHash);
      
      // Submit referral to Divvi after the transaction
      const divviService = getDivviService(this.isMainnet);
      const referralSubmitted = await divviService.submitReferral(receipt.transactionHash);
      if (referralSubmitted) {
        console.log('🎉 Divvi referral tracking completed');
      }
      
      return { success: true, hash: receipt.transactionHash };
    } catch (error: any) {
      console.error('Sell tokens error:', error);
      return { success: false, error: error.message };
    }
  }

  async getTokenBalance(tokenAddress: string, userAddress: string): Promise<string> {
    try {
      const tokenContract = new ethers.Contract(tokenAddress, SovBondingCurveTokenABI, this.provider);
      const balance = await tokenContract.balanceOf(userAddress);
      return ethers.utils.formatEther(balance);
    } catch (error) {
      return '0';
    }
  }

  async getBaseTokenBalance(baseTokenAddress: string, userAddress: string): Promise<string> {
    try {
      const tokenContract = new ethers.Contract(baseTokenAddress, ERC20ABI, this.provider);
      const balance = await tokenContract.balanceOf(userAddress);
      return ethers.utils.formatEther(balance);
    } catch (error) {
      return '0';
    }
  }

  async simulateTrade(tokenAddress: string, amount: string, isBuy: boolean): Promise<{cost: string, newPrice: string}> {
    try {
      const tokenContract = new ethers.Contract(tokenAddress, SovBondingCurveTokenABI, this.provider);
      const tokenAmount = ethers.utils.parseEther(amount);

      if (isBuy) {
        const [cost, newPrice] = await tokenContract.simulateBuy(tokenAmount);
        return {
          cost: ethers.utils.formatEther(cost),
          newPrice: ethers.utils.formatEther(newPrice)
        };
      } else {
        const [payout, newPrice] = await tokenContract.simulateSell(tokenAmount);
        return {
          cost: ethers.utils.formatEther(payout),
          newPrice: ethers.utils.formatEther(newPrice)
        };
      }
    } catch (error) {
      return { cost: '0', newPrice: '0' };
    }
  }

  async getBondingCurveParams(tokenAddress: string): Promise<{startPrice: string, slope: string, maxSupply: string}> {
    try {
      const tokenContract = new ethers.Contract(tokenAddress, SovBondingCurveTokenABI, this.provider);
      const [startPrice, slope, maxSupply] = await Promise.all([
        tokenContract.startPrice(),
        tokenContract.slope(),
        tokenContract.maxSupply()
      ]);
      
      return {
        startPrice: ethers.utils.formatEther(startPrice),
        slope: ethers.utils.formatEther(slope),
        maxSupply: ethers.utils.formatEther(maxSupply)
      };
    } catch (error) {
      console.error('Error fetching bonding curve params:', error);
      return { startPrice: '0', slope: '0', maxSupply: '0' };
    }
  }

  async calculateTokensFromBaseAmount(tokenAddress: string, baseAmount: string): Promise<{tokensReceived: string, newPrice: string}> {
    try {
      console.log('📊 Starting calculateTokensFromBaseAmount:', { tokenAddress, baseAmount });
      
      const tokenContract = new ethers.Contract(tokenAddress, SovBondingCurveTokenABI, this.provider);
      const totalSupply = await tokenContract.totalSupply();
      
      // Get bonding curve parameters
      const [startPrice, slope] = await Promise.all([
        tokenContract.startPrice(),
        tokenContract.slope()
      ]);
      
      console.log('📊 Bonding curve params:', {
        startPrice: ethers.utils.formatEther(startPrice),
        slope: ethers.utils.formatEther(slope),
        totalSupply: ethers.utils.formatEther(totalSupply),
        baseAmount
      });
      
      // Convert to ether values for calculation
      const startPriceEther = parseFloat(ethers.utils.formatEther(startPrice));
      const slopeEther = parseFloat(ethers.utils.formatEther(slope));
      const currentSupplyEther = parseFloat(ethers.utils.formatEther(totalSupply));
      const baseAmountEther = parseFloat(baseAmount);
      
      console.log('📊 Converted values:', {
        startPriceEther,
        slopeEther,
        currentSupplyEther,
        baseAmountEther
      });
      
      // If slope is 0, use linear calculation
      if (slopeEther === 0) {
        if (startPriceEther === 0) {
          throw new Error('Both startPrice and slope are zero');
        }
        const tokensReceived = baseAmountEther / startPriceEther;
        const newPrice = startPriceEther;
        console.log('📊 Linear calculation (slope=0):', { tokensReceived, newPrice });
        return {
          tokensReceived: tokensReceived.toFixed(6),
          newPrice: newPrice.toFixed(6)
        };
      }
      
      // Solve quadratic equation: baseAmount = startPrice * tokens + 0.5 * slope * ((supply + tokens)^2 - supply^2)
      // Simplified: baseAmount = startPrice * tokens + 0.5 * slope * (2 * supply * tokens + tokens^2)
      // Rearranged: 0.5 * slope * tokens^2 + (startPrice + slope * supply) * tokens - baseAmount = 0
      
      const a = 0.5 * slopeEther;
      const b = startPriceEther + slopeEther * currentSupplyEther;
      const c = -baseAmountEther;
      
      console.log('📊 Quadratic equation params:', { a, b, c });
      
      // Quadratic formula: tokens = (-b + sqrt(b^2 - 4ac)) / 2a
      const discriminant = b * b - 4 * a * c;
      
      console.log('📊 Discriminant:', discriminant);
      
      if (discriminant < 0) {
        console.error('❌ Negative discriminant, cannot solve');
        throw new Error('Invalid amount - cannot buy tokens with this base amount (negative discriminant)');
      }
      
      const tokensReceived = (-b + Math.sqrt(discriminant)) / (2 * a);
      
      console.log('📊 Calculated tokensReceived:', tokensReceived);
      
      if (!isFinite(tokensReceived) || tokensReceived <= 0) {
        console.error('❌ Invalid tokensReceived:', tokensReceived);
        throw new Error('Invalid amount - cannot buy tokens with this base amount (invalid result)');
      }
      
      // Calculate new price after this purchase
      const newSupply = currentSupplyEther + tokensReceived;
      const newPrice = startPriceEther + slopeEther * newSupply;
      
      console.log('✅ Calculation successful:', {
        tokensReceived,
        newPrice,
        newSupply
      });
      
      return {
        tokensReceived: tokensReceived.toFixed(6),
        newPrice: newPrice.toFixed(6)
      };
    } catch (error: any) {
      console.error('❌ Error calculating tokens from base amount:', error);
      console.error('Error details:', {
        message: error.message,
        stack: error.stack
      });
      return { tokensReceived: '0', newPrice: '0' };
    }
  }

  async calculateTokensFromBaseAmountWithBuffer(tokenAddress: string, baseAmount: string, userBalance: ethers.BigNumber): Promise<{
    tokensReceived: string, 
    newPrice: string, 
    actualCost: string, 
    bufferUsed: boolean
  }> {
    try {
      const tokenContract = new ethers.Contract(tokenAddress, SovBondingCurveTokenABI, this.provider);
      
      // Start with the user's desired amount
      let workingAmount = baseAmount;
      let bufferUsed = false;
      
      console.log('🔍 calculateTokensFromBaseAmountWithBuffer called with:', {
        tokenAddress,
        baseAmount,
        userBalance: ethers.utils.formatEther(userBalance)
      });
      
      // Try to calculate tokens for the exact amount first
      let tokenCalculation = await this.calculateTokensFromBaseAmount(tokenAddress, workingAmount);
      
      console.log('📊 Initial calculation result:', tokenCalculation);
      
      // Check if calculation returned 0 (indicating failure)
      if (tokenCalculation.tokensReceived === '0' || parseFloat(tokenCalculation.tokensReceived) === 0) {
        throw new Error('Token calculation returned 0. Check bonding curve parameters.');
      }
      
      let tokenAmount = ethers.utils.parseEther(tokenCalculation.tokensReceived);
      
      // Verify with contract's exact calculation
      let actualCost = await tokenContract.calculateBuyCost(tokenAmount, await tokenContract.totalSupply());
      
      console.log('📊 Contract verification:', {
        tokensToBuy: ethers.utils.formatEther(tokenAmount),
        calculatedCost: ethers.utils.formatEther(actualCost),
        userBalance: ethers.utils.formatEther(userBalance),
        canAfford: actualCost.lte(userBalance)
      });
      
      // If the contract's cost exceeds user balance, reduce the amount with a buffer
      if (actualCost.gt(userBalance)) {
        bufferUsed = true;
        console.log('⚠️ Contract cost exceeds balance, applying buffer...');
        
        // Reduce the base amount by 5% and recalculate
        const reducedAmount = parseFloat(baseAmount) * 0.95;
        workingAmount = reducedAmount.toFixed(6);
        
        tokenCalculation = await this.calculateTokensFromBaseAmount(tokenAddress, workingAmount);
        
        // Check again if calculation returned 0
        if (tokenCalculation.tokensReceived === '0' || parseFloat(tokenCalculation.tokensReceived) === 0) {
          throw new Error('Token calculation with buffer returned 0. Check bonding curve parameters.');
        }
        
        tokenAmount = ethers.utils.parseEther(tokenCalculation.tokensReceived);
        actualCost = await tokenContract.calculateBuyCost(tokenAmount, await tokenContract.totalSupply());
        
        console.log('📊 Buffer Applied:', {
          originalAmount: baseAmount,
          reducedAmount: workingAmount,
          tokensReceived: tokenCalculation.tokensReceived,
          actualCost: ethers.utils.formatEther(actualCost),
          userBalance: ethers.utils.formatEther(userBalance)
        });
      }
      
      // Final verification - ensure we can actually afford this
      if (actualCost.gt(userBalance)) {
        throw new Error(`Insufficient balance even with buffer. Contract cost: ${ethers.utils.formatEther(actualCost)}, Balance: ${ethers.utils.formatEther(userBalance)}`);
      }
      
      console.log('✅ Calculation with buffer successful:', {
        tokensReceived: tokenCalculation.tokensReceived,
        newPrice: tokenCalculation.newPrice,
        actualCost: ethers.utils.formatEther(actualCost),
        bufferUsed
      });
      
      return {
        tokensReceived: tokenCalculation.tokensReceived,
        newPrice: tokenCalculation.newPrice,
        actualCost: ethers.utils.formatEther(actualCost),
        bufferUsed
      };
    } catch (error: any) {
      console.error('❌ Error calculating tokens with buffer:', error);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
      // Throw the error instead of returning 0
      throw error;
    }
  }

  // Network switching
  switchToMainnet() {
    this.isMainnet = true;
    this.contractAddresses = CONTRACTS.MAINNET;
    this.provider = new ethers.providers.JsonRpcProvider(CELO_MAINNET_CONFIG.rpcUrl);
    this.initializeContracts();
  }

  switchToTestnet() {
    this.isMainnet = false;
    this.contractAddresses = CONTRACTS.TESTNET;
    this.provider = new ethers.providers.JsonRpcProvider(CELO_TESTNET_CONFIG.rpcUrl);
    this.initializeContracts();
  }

  getCurrentNetwork(): 'mainnet' | 'testnet' {
    return this.isMainnet ? 'mainnet' : 'testnet';
  }
}

// Default token addresses for common base tokens
export const BASE_TOKENS = {
  CELO: {
    MAINNET: '0x471EcE3750Da237f93B8E339c536989b8978a438', // CELO token
    TESTNET: '0x471EcE3750Da237f93B8E339c536989b8978a438'  // CELO token (same for testnet)
  },
  // Add other common tokens as needed
} as const;

export const getBaseTokenAddress = (symbol: string, isMainnet: boolean): string => {
  const tokens = BASE_TOKENS as any;
  return tokens[symbol]?.[isMainnet ? 'MAINNET' : 'TESTNET'] || '';
};
