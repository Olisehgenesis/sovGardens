import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { 
  TrendingUp, 
  ArrowUpRight,
  ArrowDownLeft,
  Activity,
  Loader2,
  RefreshCw
} from 'lucide-react';
import { ContractTransactionService, type TokenData } from '@/lib/contractTransactions';
import { getTokenByAddress, getTokenDisplayInfo } from '@/lib/constants';
import { ethers } from 'ethers';
import ERC20ABI from '@/abis/ERC20ABI.json';

interface TradingViewProps {
  isMainnet?: boolean;
  walletConnected?: boolean;
  userAddress?: string;
}

interface ExtendedTokenData extends TokenData {
  baseTokenInfo?: any;
}

export const TradingView: React.FC<TradingViewProps> = ({ 
  isMainnet = false, 
  walletConnected = false,
  userAddress = ''
}) => {
  const { toast } = useToast();
  const contractServiceRef = useRef<ContractTransactionService | null>(null);

  const [tokens, setTokens] = useState<ExtendedTokenData[]>([]);
  const [filteredTokens, setFilteredTokens] = useState<ExtendedTokenData[]>([]);
  const [selectedToken, setSelectedToken] = useState<ExtendedTokenData | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [tradeAmount, setTradeAmount] = useState('');
  const [baseTokenAmount, setBaseTokenAmount] = useState('');
  const [tradeType, setTradeType] = useState<'buy' | 'sell'>('buy');
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingTokens, setIsLoadingTokens] = useState(true);
  const [tokenBalance, setTokenBalance] = useState('0');
  const [baseTokenBalance, setBaseTokenBalance] = useState('0');
  const [tradePreview, setTradePreview] = useState<{cost: string, newPrice: string, tokensReceived?: string, bufferUsed?: boolean} | null>(null);
  const [isCalculatingPreview, setIsCalculatingPreview] = useState(false);
  const [bondingCurveParams, setBondingCurveParams] = useState<{startPrice: string, slope: string, maxSupply: string} | null>(null);

  useEffect(() => {
    console.log('🔄 Initializing contract service for network:', isMainnet ? 'mainnet' : 'testnet');
    contractServiceRef.current = new ContractTransactionService(isMainnet);
    loadTokens();
  }, [isMainnet]);

  useEffect(() => {
    if (selectedToken && userAddress) {
      loadUserBalances();
    }
  }, [selectedToken, userAddress]);

  // Ensure selectedToken always has baseTokenInfo
  useEffect(() => {
    if (selectedToken && !selectedToken.baseTokenInfo) {
      setSelectedToken(ensureTokenHasBaseInfo(selectedToken));
    }
  }, [selectedToken]);

  // Update trade preview when amount changes
  useEffect(() => {
    console.log('🔄 Trade preview effect triggered:', {
      selectedToken: !!selectedToken,
      contractService: !!contractServiceRef.current,
      tradeAmount,
      baseTokenAmount,
      tradeType,
      userAddress: !!userAddress
    });
    
    if (selectedToken && contractServiceRef.current) {
      // Add a small delay to ensure contract service is ready
      const timer = setTimeout(() => {
        updateTradePreview();
      }, 100);
      
      return () => clearTimeout(timer);
    } else {
      setTradePreview(null);
    }
  }, [selectedToken, tradeAmount, baseTokenAmount, tradeType, userAddress]);

  const loadTokens = async (showRefreshToast = false) => {
    try {
      setIsLoadingTokens(!showRefreshToast);
      
      const contractService = contractServiceRef.current;
      if (!contractService) return;

      const launches = await contractService.getAllLaunches();
      
      // Enhance tokens with base token info
      const enhancedTokens = await Promise.all(launches.map(async (token) => {
        let baseTokenInfo = getTokenByAddress(token.baseToken, isMainnet);
        
        // If we can't find the base token info, try to get it from the contract
        if (!baseTokenInfo && token.baseToken && contractService) {
          try {
            const provider = new ethers.providers.JsonRpcProvider(isMainnet ? 'https://rpc.ankr.com/celo' : 'https://rpc.ankr.com/celo_sepolia');
            const baseTokenContract = new ethers.Contract(token.baseToken, ERC20ABI, provider);
            const [name, symbol, decimals] = await Promise.all([
              baseTokenContract.name(),
              baseTokenContract.symbol(),
              baseTokenContract.decimals()
            ]);
            
            baseTokenInfo = {
              name,
              symbol,
              address: token.baseToken,
              decimals,
              category: 'crypto' as const
            };
          } catch (error) {
            console.warn('Could not fetch base token info for:', token.baseToken, error);
            // Use intelligent fallback
            const displayInfo = getTokenDisplayInfo(token.baseToken, isMainnet);
            baseTokenInfo = {
              name: displayInfo.name,
              symbol: displayInfo.symbol,
              address: token.baseToken,
              decimals: 18,
              category: displayInfo.category as 'native' | 'stable' | 'crypto'
            };
          }
        }
        
        // If still no baseTokenInfo, use intelligent fallback
        if (!baseTokenInfo) {
          const displayInfo = getTokenDisplayInfo(token.baseToken, isMainnet);
          baseTokenInfo = {
            name: displayInfo.name,
            symbol: displayInfo.symbol,
            address: token.baseToken,
            decimals: 18,
            category: displayInfo.category as 'native' | 'stable' | 'crypto'
          };
        }
        
        return {
          ...token,
          baseTokenInfo
        };
      }));
      
      setTokens(enhancedTokens);
      setFilteredTokens(enhancedTokens);
      
      // Apply current filter
      if (selectedFilter !== 'all') {
        filterTokens(selectedFilter, enhancedTokens);
      }
      
      if (launches.length > 0 && !selectedToken) {
        const firstToken = ensureTokenHasBaseInfo(enhancedTokens[0]);
        setSelectedToken(firstToken);
        loadBondingCurveParams(firstToken.address);
      }
      
      if (showRefreshToast) {
        toast({
          title: "Refreshed",
          description: `Found ${launches.length} tokens`
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to load tokens"
      });
    } finally {
      setIsLoadingTokens(false);
    }
  };

  const filterTokens = (filter: string, tokenList = tokens) => {
    setSelectedFilter(filter);
    
    if (filter === 'all') {
      setFilteredTokens(tokenList);
      return;
    }
    
    const filtered = tokenList.filter(token => {
      if (filter === 'stable') return token.baseTokenInfo?.category === 'stable';
      if (filter === 'native') return token.baseTokenInfo?.category === 'native';
      if (filter === 'crypto') return token.baseTokenInfo?.category === 'crypto';
      return true;
    });
    
    setFilteredTokens(filtered);
  };

  const loadUserBalances = async () => {
    if (!selectedToken || !userAddress || !contractServiceRef.current) return;

    try {
      const [tokenBal, baseBal] = await Promise.all([
        contractServiceRef.current.getTokenBalance(selectedToken.address, userAddress),
        contractServiceRef.current.getBaseTokenBalance(selectedToken.baseToken, userAddress)
      ]);
      
      setTokenBalance(parseFloat(tokenBal).toFixed(4));
      setBaseTokenBalance(parseFloat(baseBal).toFixed(4));
    } catch (error) {
      console.error('Error loading balances:', error);
    }
  };

  const ensureTokenHasBaseInfo = (token: ExtendedTokenData): ExtendedTokenData => {
    if (token.baseTokenInfo) {
      return token;
    }
    
    // If no baseTokenInfo, try to get it
    let baseTokenInfo = getTokenByAddress(token.baseToken, isMainnet);
    
    if (!baseTokenInfo) {
      const displayInfo = getTokenDisplayInfo(token.baseToken, isMainnet);
      baseTokenInfo = {
        name: displayInfo.name,
        symbol: displayInfo.symbol,
        address: token.baseToken,
        decimals: 18,
        category: displayInfo.category as 'native' | 'stable' | 'crypto'
      };
    }
    
    return {
      ...token,
      baseTokenInfo
    };
  };

  const updateTradePreview = async () => {
    console.log('📊 updateTradePreview called:', {
      selectedToken: !!selectedToken,
      contractService: !!contractServiceRef.current,
      tradeAmount,
      baseTokenAmount,
      tradeType,
      userAddress: !!userAddress
    });
    
    if (!selectedToken || !contractServiceRef.current) return;

    setIsCalculatingPreview(true);
    try {
      let preview;
      
      if (tradeType === 'buy') {
        if (baseTokenAmount && parseFloat(baseTokenAmount) > 0) {
          console.log('💰 Calculating buy preview with base amount:', baseTokenAmount);
          // For base token amount, we can calculate without user balance for preview
          // Only use buffer calculation if user is connected
          if (userAddress) {
            console.log('👤 User connected, using buffer calculation');
            // Get user's base token balance for buffer calculation
            const baseTokenBalance = await contractServiceRef.current.getBaseTokenBalance(
              selectedToken.baseToken, 
              userAddress
            );
            const balanceWei = ethers.utils.parseEther(baseTokenBalance);
            
            // Calculate tokens from base amount with buffer
            preview = await contractServiceRef.current.calculateTokensFromBaseAmountWithBuffer(
              selectedToken.address, 
              baseTokenAmount,
              balanceWei
            );
            setTradePreview({
              cost: preview.actualCost,
              newPrice: preview.newPrice,
              tokensReceived: preview.tokensReceived,
              bufferUsed: preview.bufferUsed
            });
          } else {
            console.log('👤 User not connected, using basic calculation');
            // User not connected, just show basic calculation
            preview = await contractServiceRef.current.calculateTokensFromBaseAmount(
              selectedToken.address, 
              baseTokenAmount
            );
            setTradePreview({
              cost: baseTokenAmount,
              newPrice: preview.newPrice,
              tokensReceived: preview.tokensReceived,
              bufferUsed: false
            });
          }
        } else if (tradeAmount && parseFloat(tradeAmount) > 0) {
          console.log('💰 Calculating buy preview with token amount:', tradeAmount);
          // Calculate cost from token amount
          preview = await contractServiceRef.current.simulateTrade(
            selectedToken.address, 
            tradeAmount, 
            true
          );
          setTradePreview({
            cost: preview.cost,
            newPrice: preview.newPrice,
            tokensReceived: tradeAmount,
            bufferUsed: false
          });
        } else {
          console.log('⚠️ No valid amount provided for buy preview');
          setTradePreview(null);
        }
      } else {
        // For sell, use token amount
        if (tradeAmount && parseFloat(tradeAmount) > 0) {
          console.log('💰 Calculating sell preview with token amount:', tradeAmount);
          preview = await contractServiceRef.current.simulateTrade(
            selectedToken.address, 
            tradeAmount, 
            false
          );
          setTradePreview({
            cost: preview.cost,
            newPrice: preview.newPrice,
            bufferUsed: false
          });
        } else {
          console.log('⚠️ No valid amount provided for sell preview');
          setTradePreview(null);
        }
      }
      
      console.log('✅ Trade preview updated:', preview);
    } catch (error) {
      console.error('❌ Error updating trade preview:', error);
      setTradePreview(null);
    } finally {
      setIsCalculatingPreview(false);
    }
  };

  const loadBondingCurveParams = async (tokenAddress: string) => {
    if (!contractServiceRef.current) return;
    
    try {
      const params = await contractServiceRef.current.getBondingCurveParams(tokenAddress);
      setBondingCurveParams(params);
      console.log('📊 Bonding Curve Params:', params);
    } catch (error) {
      console.error('Error loading bonding curve params:', error);
      setBondingCurveParams(null);
    }
  };

  const handleTokenSelect = (token: ExtendedTokenData) => {
    const tokenWithBaseInfo = ensureTokenHasBaseInfo(token);
    setSelectedToken(tokenWithBaseInfo);
    loadBondingCurveParams(token.address);
  };

  const handleTrade = async () => {
    if (!walletConnected) {
      toast({
        title: "Connect Wallet",
        description: "Connect wallet to trade"
      });
      return;
    }

    if (!selectedToken || (!tradeAmount && !baseTokenAmount)) {
      toast({
        title: "Invalid Trade",
        description: "Select token and enter amount"
      });
      return;
    }

    setIsLoading(true);
    try {
      const contractService = contractServiceRef.current;
      if (!contractService) throw new Error('Service not ready');

      await contractService.connectWallet();
      
      let result;
      if (tradeType === 'buy') {
        console.log('🔍 Trade Debug:', {
          baseTokenAmount,
          tradeAmount,
          hasBaseTokenAmount: !!baseTokenAmount,
          hasTradeAmount: !!tradeAmount
        });
        
        if (baseTokenAmount) {
          // Buy with base token amount
          console.log('📝 Using buyTokensWithBaseAmount with amount:', baseTokenAmount);
          result = await contractService.buyTokensWithBaseAmount(selectedToken.address, baseTokenAmount);
        } else {
          // Buy with token amount
          console.log('📝 Using buyTokens with amount:', tradeAmount);
          result = await contractService.buyTokens(selectedToken.address, tradeAmount);
        }
      } else {
        result = await contractService.sellTokens(selectedToken.address, tradeAmount);
      }

      if (result.success) {
        const amountDisplay = tradeType === 'buy' 
          ? (baseTokenAmount ? `${tradePreview?.tokensReceived || '0'} ${selectedToken.symbol}` : `${tradeAmount} ${selectedToken.symbol}`)
          : `${tradeAmount} ${selectedToken.symbol}`;
          
        toast({
          title: "Success! 🎉",
          description: `${tradeType === 'buy' ? 'Bought' : 'Sold'} ${amountDisplay}`
        });
        
        setTradeAmount('');
        setBaseTokenAmount('');
        await loadUserBalances();
        await loadTokens();
      } else {
        console.error('Trade failed:', result.error);
        toast({
          title: "Transaction Failed",
          description: result.error || `Failed to ${tradeType}. Check console for details.`
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message
      });
    } finally {
      setIsLoading(false);
    }
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  if (isLoadingTokens && tokens.length === 0) {
    return (
      <div className="container mx-auto px-6 py-8 max-w-6xl">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
            <p className="text-muted-foreground">Loading tokens...</p>
          </div>
        </div>
      </div>
    );
  }

  if (tokens.length === 0 && !isLoadingTokens) {
    return (
      <div className="container mx-auto px-6 py-8 max-w-6xl">
        <div className="text-center py-12">
          <Activity className="w-16 h-16 text-muted-foreground/40 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-muted-foreground mb-2">No Tokens</h2>
          <p className="text-muted-foreground mb-4">
            No tokens launched yet on {isMainnet ? 'Mainnet' : 'Sepolia'}
          </p>
          <Button 
            onClick={() => loadTokens(true)}
            variant="outline"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-6 py-12 max-w-6xl">
      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-secondary mb-4">Token Trading</h1>
        <p className="text-muted-foreground text-lg mb-4">
          Trade bonding curve tokens on {isMainnet ? 'Celo Mainnet' : 'Celo Sepolia'}
        </p>
        <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 max-w-2xl mx-auto">
          <p className="text-sm text-primary font-medium mb-2">💡 How Token Trading Works</p>
          <p className="text-xs text-muted-foreground mb-2">
            Each token is backed by a specific currency (like cUSD, CELO, etc.). 
            You must have the backing currency to buy tokens, and you'll receive the backing currency when you sell.
          </p>
          <div className="bg-green-50 border border-green-200 rounded p-2 mt-2">
            <p className="text-xs text-green-700 font-medium">✅ Transaction Safety</p>
            <p className="text-xs text-green-600">
              We automatically verify your balance and apply safety buffers to prevent failed transactions. 
              If needed, we'll reduce your amount by 5% to ensure success.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Token List */}
        <Card className="glass-card shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              Tokens
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* Filter Tabs */}
            <div className="mb-4">
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={selectedFilter === 'all' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => filterTokens('all')}
                >
                  All ({tokens.length})
                </Button>
                <Button
                  variant={selectedFilter === 'stable' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => filterTokens('stable')}
                >
                  Stable
                </Button>
                <Button
                  variant={selectedFilter === 'native' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => filterTokens('native')}
                >
                  Native
                </Button>
                <Button
                  variant={selectedFilter === 'crypto' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => filterTokens('crypto')}
                >
                  Crypto
                </Button>
              </div>
            </div>

            <div className="space-y-3 max-h-96 overflow-y-auto">
              {filteredTokens.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p>No tokens found for this filter</p>
                </div>
              ) : (
                filteredTokens.map((token) => (
                  <div
                    key={token.address}
                    onClick={() => handleTokenSelect(token)}
                    className={`p-4 rounded-lg cursor-pointer border transition-all ${
                      selectedToken?.address === token.address
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <h3 className="font-semibold">{token.symbol}</h3>
                        <p className="text-xs text-muted-foreground">{token.name}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {token.baseTokenInfo && (
                          <Badge 
                            variant="outline" 
                            className={`text-xs ${
                              token.baseTokenInfo.category === 'stable' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                              token.baseTokenInfo.category === 'native' ? 'bg-accent/10 text-accent border-accent/20' :
                              'bg-purple-50 text-purple-700 border-purple-200'
                            }`}
                          >
                            {token.baseTokenInfo.symbol}
                          </Badge>
                        )}
                        <Badge className={token.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                          {token.isActive ? 'Active' : 'Paused'}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <div className="text-right">
                        <p className="text-sm font-medium">
                          {token.currentPrice.toFixed(6)} {token.baseTokenInfo?.symbol || 'Unknown'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Supply: {token.totalSupply.toLocaleString()}
                        </p>
                        <p className="text-xs text-primary font-medium">
                          Buy with {token.baseTokenInfo?.symbol || 'Unknown'}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Token Details */}
        {selectedToken && (
          <Card className="glass-card shadow-card">
            <CardHeader>
              <CardTitle className="text-xl">{selectedToken.name}</CardTitle>
              <p className="text-sm text-muted-foreground">
                {selectedToken.symbol} • by {formatAddress(selectedToken.creator)}
              </p>
              <div className="mt-2">
                <Badge 
                  variant="outline" 
                  className={`text-xs ${
                    selectedToken.baseTokenInfo?.category === 'stable' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                    selectedToken.baseTokenInfo?.category === 'native' ? 'bg-accent/10 text-accent border-accent/20' :
                    'bg-purple-50 text-purple-700 border-purple-200'
                  }`}
                >
                  💰 Backed by {selectedToken.baseTokenInfo?.symbol || 'Unknown'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="text-center">
                  <div className="text-lg font-bold text-secondary">
                    {selectedToken.currentPrice.toFixed(6)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Price ({selectedToken.baseTokenInfo?.symbol || 'Unknown'})
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold">
                    {selectedToken.totalSupply.toLocaleString()}
                  </div>
                  <div className="text-xs text-muted-foreground">Supply</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-primary">
                    {selectedToken.liquidityLocked.toFixed(2)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Locked {selectedToken.baseTokenInfo?.symbol || 'Unknown'}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold">
                    {((selectedToken.totalSupply / selectedToken.maxSupply) * 100).toFixed(1)}%
                  </div>
                  <div className="text-xs text-muted-foreground">Progress</div>
                </div>
              </div>

              {/* Bonding Curve Parameters */}
              {bondingCurveParams && (
                <div className="mb-6 p-4 bg-secondary/5 border border-secondary/20 rounded-lg">
                  <h4 className="text-sm font-medium text-secondary mb-3">📊 Bonding Curve Parameters</h4>
                  <div className="grid grid-cols-3 gap-4 text-xs">
                    <div>
                      <div className="text-muted-foreground">Start Price</div>
                      <div className="font-medium">{parseFloat(bondingCurveParams.startPrice).toFixed(6)} {selectedToken.baseTokenInfo?.symbol}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Slope</div>
                      <div className="font-medium">{parseFloat(bondingCurveParams.slope).toFixed(8)} {selectedToken.baseTokenInfo?.symbol}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Max Supply</div>
                      <div className="font-medium">{parseFloat(bondingCurveParams.maxSupply).toFixed(0)} tokens</div>
                    </div>
                  </div>
                  <div className="mt-3 text-xs text-muted-foreground">
                    💡 <strong>Price Impact Explanation:</strong> The slope ({parseFloat(bondingCurveParams.slope).toFixed(8)}) determines how fast the price increases. 
                    With a high slope, each token purchase significantly increases the price for the next buyer.
                  </div>
                </div>
              )}

              {/* Chart Placeholder */}
              <div className="h-32 bg-gradient-to-r from-primary/10 to-secondary/10 rounded-lg flex items-center justify-center mb-6">
                <div className="text-center">
                  <TrendingUp className="w-8 h-8 text-primary/40 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Price Chart</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Trading Panel */}
        {selectedToken && (
          <Card className="glass-card shadow-card">
            <CardHeader>
              <CardTitle>Trade {selectedToken.symbol}</CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs value={tradeType} onValueChange={(value) => setTradeType(value as 'buy' | 'sell')} className="space-y-4">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="buy">
                    <ArrowUpRight className="w-4 h-4 mr-1" />
                    Buy
                  </TabsTrigger>
                  <TabsTrigger value="sell">
                    <ArrowDownLeft className="w-4 h-4 mr-1" />
                    Sell
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="buy" className="space-y-4">
                  <div className="space-y-4">
                    {/* Base Token Amount Input */}
                    <div>
                      <Label htmlFor="baseTokenAmount">Amount to Spend ({selectedToken.baseTokenInfo?.symbol || 'Unknown'})</Label>
                      <Input
                        id="baseTokenAmount"
                        type="number"
                        placeholder="0.0"
                        value={baseTokenAmount}
                        onChange={(e) => {
                          setBaseTokenAmount(e.target.value);
                          setTradeAmount(''); // Clear token amount when base amount changes
                        }}
                      />
                      <div className="text-xs text-muted-foreground mt-1">
                        Balance: {baseTokenBalance} {selectedToken.baseTokenInfo?.symbol || 'Unknown'}
                      </div>
                    </div>

                    {/* OR Divider */}
                    <div className="flex items-center">
                      <div className="flex-1 border-t border-border"></div>
                      <span className="px-2 text-xs text-muted-foreground">OR</span>
                      <div className="flex-1 border-t border-border"></div>
                    </div>

                    {/* Token Amount Input */}
                    <div>
                      <Label htmlFor="buyAmount">Amount to Buy ({selectedToken.symbol})</Label>
                      <Input
                        id="buyAmount"
                        type="number"
                        placeholder="0.0"
                        value={tradeAmount}
                        onChange={(e) => {
                          setTradeAmount(e.target.value);
                          setBaseTokenAmount(''); // Clear base amount when token amount changes
                        }}
                      />
                    </div>
                    
                    {/* Trade Preview */}
                    {isCalculatingPreview && (tradeAmount || baseTokenAmount) && (
                      <div className="mt-3 p-3 bg-primary/5 border border-primary/20 rounded-lg">
                        <div className="text-sm font-medium text-primary mb-2 flex items-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Calculating Trade Preview...
                        </div>
                      </div>
                    )}
                    
                    {tradePreview && (tradeAmount || baseTokenAmount) && !isCalculatingPreview && (
                      <div className="mt-3 p-3 bg-primary/5 border border-primary/20 rounded-lg">
                        <div className="text-sm font-medium text-primary mb-2">Trade Preview</div>
                        <div className="space-y-1 text-xs">
                          {baseTokenAmount ? (
                            <>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">You'll spend:</span>
                                <span className="font-medium">
                                  {parseFloat(tradePreview.cost).toFixed(6)} {selectedToken.baseTokenInfo?.symbol || 'Unknown'}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">You'll receive:</span>
                                <span className="font-medium">
                                  {parseFloat(tradePreview.tokensReceived || '0').toFixed(6)} {selectedToken.symbol}
                                </span>
                              </div>
                              {tradePreview.bufferUsed && (
                                <div className="flex justify-between">
                                  <span className="text-amber-600">⚠️ Buffer Applied:</span>
                                  <span className="font-medium text-amber-600">
                                    Amount reduced by 5% for safety
                                  </span>
                                </div>
                              )}
                            </>
                          ) : (
                            <>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Cost:</span>
                                <span className="font-medium">
                                  {parseFloat(tradePreview.cost).toFixed(6)} {selectedToken.baseTokenInfo?.symbol || 'Unknown'}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">You'll receive:</span>
                                <span className="font-medium">
                                  {parseFloat(tradePreview.tokensReceived || '0').toFixed(6)} {selectedToken.symbol}
                                </span>
                              </div>
                            </>
                          )}
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">New Price:</span>
                            <span className="font-medium">
                              {parseFloat(tradePreview.newPrice).toFixed(6)} {selectedToken.baseTokenInfo?.symbol || 'Unknown'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Price Impact:</span>
                            <span className={`font-medium ${
                              parseFloat(tradePreview.newPrice) > selectedToken.currentPrice 
                                ? 'text-green-600' 
                                : 'text-red-600'
                            }`}>
                              {((parseFloat(tradePreview.newPrice) - selectedToken.currentPrice) / selectedToken.currentPrice * 100).toFixed(2)}%
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <Button 
                    onClick={handleTrade}
                    disabled={isLoading || (!tradeAmount && !baseTokenAmount) || !selectedToken.isActive}
                    className="w-full bg-gradient-primary"
                    size="lg"
                  >
                    {isLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4 mr-2" />
                    )}
                    {isLoading ? 'Buying...' : `Buy ${selectedToken.symbol} with ${selectedToken.baseTokenInfo?.symbol || 'Unknown'}`}
                  </Button>
                  
                  {/* Currency Info */}
                  <div className="text-center text-xs text-muted-foreground">
                    💡 You need {selectedToken.baseTokenInfo?.symbol || 'Unknown'} to buy this token
                  </div>
                </TabsContent>

                <TabsContent value="sell" className="space-y-4">
                  <div>
                    <Label htmlFor="sellAmount">Amount to Sell</Label>
                    <Input
                      id="sellAmount"
                      type="number"
                      placeholder="0.0"
                      value={tradeAmount}
                      onChange={(e) => setTradeAmount(e.target.value)}
                    />
                    <div className="text-xs text-muted-foreground mt-1">
                      Balance: {tokenBalance} {selectedToken.symbol}
                    </div>
                    
                    {/* Trade Preview */}
                    {tradePreview && tradeAmount && (
                      <div className="mt-3 p-3 bg-secondary/5 border border-secondary/20 rounded-lg">
                        <div className="text-sm font-medium text-secondary mb-2">Trade Preview</div>
                        <div className="space-y-1 text-xs">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">You'll Receive:</span>
                            <span className="font-medium">
                              {parseFloat(tradePreview.cost).toFixed(6)} {selectedToken.baseTokenInfo?.symbol || 'Unknown'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">New Price:</span>
                            <span className="font-medium">
                              {parseFloat(tradePreview.newPrice).toFixed(6)} {selectedToken.baseTokenInfo?.symbol || 'Unknown'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Price Impact:</span>
                            <span className={`font-medium ${
                              parseFloat(tradePreview.newPrice) < selectedToken.currentPrice 
                                ? 'text-green-600' 
                                : 'text-red-600'
                            }`}>
                              {((selectedToken.currentPrice - parseFloat(tradePreview.newPrice)) / selectedToken.currentPrice * 100).toFixed(2)}%
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <Button 
                    onClick={handleTrade}
                    disabled={isLoading || !tradeAmount || !selectedToken.isActive}
                    className="w-full bg-gradient-secondary"
                    size="lg"
                  >
                    {isLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <ArrowDownLeft className="w-4 h-4 mr-2" />
                    )}
                    {isLoading ? 'Selling...' : `Sell ${selectedToken.symbol}`}
                  </Button>
                </TabsContent>
              </Tabs>

              {/* Quick Actions */}
              <div className="mt-6 space-y-3">
                <Label className="text-xs font-medium text-muted-foreground">Quick Buy</Label>
                <div className="grid grid-cols-4 gap-2">
                  {['25%', '50%', '75%', 'MAX'].map((percent) => (
                    <Button
                      key={percent}
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const balance = tradeType === 'buy' ? parseFloat(baseTokenBalance) : parseFloat(tokenBalance);
                        const percentage = percent === 'MAX' ? 1 : parseInt(percent) / 100;
                        setTradeAmount((balance * percentage).toString());
                      }}
                      className="text-xs"
                    >
                      {percent}
                    </Button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};
