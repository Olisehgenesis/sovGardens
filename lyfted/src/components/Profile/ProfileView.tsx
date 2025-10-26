import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { 
  User, 
  Rocket, 
  Activity,
  TrendingUp,
  Wallet,
  ExternalLink,
  Copy,
  RefreshCw,
  Loader2,
  ShoppingCart,
  PieChart
} from 'lucide-react';
import { ContractTransactionService, type TokenData } from '@/lib/contractTransactions';
import { getNetworkConfig } from '@/lib/config';
import { getTokenByAddress } from '@/lib/constants';

interface ProfileViewProps {
  isMainnet?: boolean;
  walletConnected?: boolean;
  userAddress?: string;
}

interface UserTokenData extends TokenData {
  userBalance: number;
  isCreator: boolean;
  baseTokenInfo?: any;
}

export const ProfileView: React.FC<ProfileViewProps> = ({ 
  isMainnet = false, 
  walletConnected = false,
  userAddress = ''
}) => {
  const { toast } = useToast();
  const contractServiceRef = useRef<ContractTransactionService | null>(null);

  const [userTokens, setUserTokens] = useState<UserTokenData[]>([]);
  const [launchedTokens, setLaunchedTokens] = useState<UserTokenData[]>([]);
  const [ownedTokens, setOwnedTokens] = useState<UserTokenData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState({
    totalLaunches: 0,
    totalValueLocked: 0,
    totalPortfolioValue: 0,
    totalOwnedTokens: 0,
    totalTrades: 0,
    totalVolume: 0,
    avgTokenPrice: 0
  });

  useEffect(() => {
    contractServiceRef.current = new ContractTransactionService(isMainnet);
    if (walletConnected && userAddress) {
      loadUserData();
    }
  }, [isMainnet, walletConnected, userAddress]);

  const loadUserData = async () => {
    if (!userAddress || !contractServiceRef.current) return;

    console.log('🔍 Loading user data for:', {
      userAddress,
      isMainnet,
      network: isMainnet ? 'MAINNET' : 'TESTNET'
    });

    setIsLoading(true);
    try {
      const contractService = contractServiceRef.current;
      const allLaunches = await contractService.getAllLaunches();
      
      console.log('📊 Found launches:', allLaunches.length, 'on', isMainnet ? 'MAINNET' : 'TESTNET');
      
      if (allLaunches.length === 0) {
        setUserTokens([]);
        setLaunchedTokens([]);
        setOwnedTokens([]);
        setStats({
          totalLaunches: 0,
          totalValueLocked: 0,
          totalPortfolioValue: 0,
          totalOwnedTokens: 0,
          totalTrades: 0,
          totalVolume: 0,
          avgTokenPrice: 0
        });
        return;
      }

      const userTokenData: UserTokenData[] = [];
      let totalPortfolioValue = 0;
      let totalValueLocked = 0;

      for (const token of allLaunches) {
        try {
          const isCreator = token.creator.toLowerCase() === userAddress.toLowerCase();
          const userBalance = await contractService.getTokenBalance(token.address, userAddress);
          const balanceNum = parseFloat(userBalance);
          
          console.log(`🔍 Token ${token.symbol} (${token.address}):`, {
            isCreator,
            userBalance,
            balanceNum,
            userAddress,
            creator: token.creator
          });
          
          // Include all tokens for debugging, but mark owned ones
          const userTokenInfo: UserTokenData = {
            ...token,
            userBalance: balanceNum,
            isCreator: isCreator,
            baseTokenInfo: getTokenByAddress(token.baseToken, isMainnet)
          };
          
          // Always add to userTokenData for "All" tab
          userTokenData.push(userTokenInfo);
          
          // Only count portfolio value for tokens with balance
          if (balanceNum > 0) {
            totalPortfolioValue += balanceNum * token.currentPrice;
          }
          
          if (isCreator) {
            totalValueLocked += token.liquidityLocked;
          }
        } catch (error) {
          console.error(`Error processing token ${token.symbol}:`, error);
        }
      }

      const launched = userTokenData.filter(token => token.isCreator);
      const owned = userTokenData.filter(token => !token.isCreator && token.userBalance > 0);
      
      setUserTokens(userTokenData);
      setLaunchedTokens(launched);
      setOwnedTokens(owned);

      // Calculate additional stats
      const totalTrades = owned.length; // Simplified - could be enhanced with actual trade history
      const totalVolume = totalPortfolioValue; // Portfolio value as volume proxy
      const avgTokenPrice = owned.length > 0 ? totalPortfolioValue / owned.reduce((sum, token) => sum + token.userBalance, 0) : 0;

      setStats({
        totalLaunches: launched.length,
        totalValueLocked,
        totalPortfolioValue,
        totalOwnedTokens: owned.length,
        totalTrades,
        totalVolume,
        avgTokenPrice
      });

      toast({
        title: "Profile Updated",
        description: `${launched.length} launched, ${owned.length} owned`
      });

    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to load profile"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const copyAddress = (address: string) => {
    navigator.clipboard.writeText(address);
    toast({
      title: "Copied",
      description: "Address copied"
    });
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 8)}...${address.slice(-6)}`;
  };

  const openOnExplorer = (address: string) => {
    const config = getNetworkConfig(isMainnet);
    const url = `${config.explorerUrl}/address/${address}`;
    window.open(url, '_blank');
  };

  const renderTokenCard = (token: UserTokenData) => (
    <div key={token.address} className="p-4 border rounded-lg glass-card">
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold">{token.name}</h3>
            <Badge variant="outline" className="text-xs">{token.symbol}</Badge>
            {token.isCreator && (
              <Badge className="bg-primary text-primary-foreground text-xs">Creator</Badge>
            )}
            {token.userBalance > 0 && !token.isCreator && (
              <Badge className="bg-green-100 text-green-800 text-xs">Owned</Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">{formatAddress(token.address)}</p>
        </div>
        <div className="flex gap-1">
          {token.baseTokenInfo && (
            <Badge 
              variant="outline" 
              className="text-xs bg-celo-green/10 text-celo-green border-celo-green/20"
            >
              {token.baseTokenInfo.symbol}
            </Badge>
          )}
          <Button variant="ghost" size="sm" onClick={() => copyAddress(token.address)}>
            <Copy className="w-3 h-3" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => openOnExplorer(token.address)}>
            <ExternalLink className="w-3 h-3" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-3">
        <div className="text-center">
          <div className="text-sm font-semibold text-secondary">{token.currentPrice.toFixed(6)}</div>
          <div className="text-xs text-muted-foreground">
            Price ({token.baseTokenInfo?.symbol || 'TOKEN'})
          </div>
        </div>
        <div className="text-center">
          <div className={`text-sm font-semibold ${token.userBalance > 0 ? 'text-accent' : 'text-muted-foreground'}`}>
            {token.userBalance.toFixed(4)}
          </div>
          <div className="text-xs text-muted-foreground">Your Balance</div>
        </div>
        <div className="text-center">
          <div className="text-sm font-semibold">{token.totalSupply.toLocaleString()}</div>
          <div className="text-xs text-muted-foreground">Supply</div>
        </div>
      </div>

      {token.userBalance > 0 && (
        <div className="p-2 bg-muted rounded text-center mb-3">
          <span className="text-sm font-medium">
            Value: {(token.userBalance * token.currentPrice).toFixed(6)} {token.baseTokenInfo?.symbol || 'TOKEN'}
          </span>
        </div>
      )}

      <div className="flex justify-between text-xs text-muted-foreground">
        <span>
          TVL: {token.liquidityLocked.toFixed(2)} {token.baseTokenInfo?.symbol || 'TOKEN'}
        </span>
        <Badge className={token.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
          {token.isActive ? 'Active' : 'Paused'}
        </Badge>
      </div>
    </div>
  );

  if (!walletConnected) {
    return (
      <div className="container mx-auto px-6 py-8 max-w-4xl">
        <div className="text-center py-12">
          <Wallet className="w-16 h-16 text-muted-foreground/40 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-muted-foreground mb-2">Connect Wallet</h2>
          <p className="text-muted-foreground">Connect your wallet to view your profile</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-6 py-12 max-w-5xl">
      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-accent mb-4">My Profile</h1>
        <p className="text-muted-foreground text-lg">
          Your DeFi portfolio on {isMainnet ? 'Celo Mainnet' : 'Celo Sepolia'}
        </p>
        <div className="flex items-center justify-center gap-2 mt-4">
          <User className="w-4 h-4 text-primary" />
          <code className="bg-muted px-2 py-1 rounded text-sm">{formatAddress(userAddress)}</code>
          <Button variant="ghost" size="sm" onClick={() => copyAddress(userAddress)}>
            <Copy className="w-3 h-3" />
          </Button>
          <Button variant="outline" size="sm" onClick={loadUserData} disabled={isLoading}>
            {isLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card className="glass-card shadow-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Launched</CardTitle>
            <Rocket className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{stats.totalLaunches}</div>
          </CardContent>
        </Card>

        <Card className="glass-card shadow-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">TVL</CardTitle>
            <TrendingUp className="h-4 w-4 text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-secondary">{stats.totalValueLocked.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Assets locked</p>
          </CardContent>
        </Card>

        <Card className="glass-card shadow-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Portfolio</CardTitle>
            <PieChart className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-accent">{stats.totalPortfolioValue.toFixed(4)}</div>
            <p className="text-xs text-muted-foreground">Total value</p>
          </CardContent>
        </Card>

        <Card className="glass-card shadow-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Owned</CardTitle>
            <ShoppingCart className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{stats.totalOwnedTokens}</div>
          </CardContent>
        </Card>
      </div>

      {/* Additional Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="glass-card shadow-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Trades</CardTitle>
            <Activity className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-accent">{stats.totalTrades}</div>
            <p className="text-xs text-muted-foreground">Token purchases</p>
          </CardContent>
        </Card>

        <Card className="glass-card shadow-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Trading Volume</CardTitle>
            <TrendingUp className="h-4 w-4 text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-secondary">{stats.totalVolume.toFixed(4)}</div>
            <p className="text-xs text-muted-foreground">CELO volume</p>
          </CardContent>
        </Card>

        <Card className="glass-card shadow-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Token Price</CardTitle>
            <PieChart className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{stats.avgTokenPrice.toFixed(6)}</div>
            <p className="text-xs text-muted-foreground">CELO per token</p>
          </CardContent>
        </Card>
      </div>

      {/* Debug Section - Remove this after fixing */}
      {process.env.NODE_ENV === 'development' && (
        <Card className="glass-card shadow-card mb-8">
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">Debug Info</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs space-y-1">
              <div>User Address: {userAddress}</div>
              <div>Network: <span className={isMainnet ? 'text-green-600 font-bold' : 'text-orange-600 font-bold'}>{isMainnet ? 'MAINNET (42220)' : 'TESTNET (11142220)'}</span></div>
              <div>Total Tokens Found: {userTokens.length}</div>
              <div>Launched Tokens: {launchedTokens.length}</div>
              <div>Owned Tokens: {ownedTokens.length}</div>
              <div className="mt-2">
                <div className="font-medium">Token Balances:</div>
                {userTokens.map(token => (
                  <div key={token.address} className="ml-2">
                    {token.symbol}: {token.userBalance} (Creator: {token.isCreator ? 'Yes' : 'No'})
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Actions */}
      <Card className="glass-card shadow-card mb-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Rocket className="w-5 h-5 text-primary" />
            Quick Actions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button 
              variant="outline" 
              className="h-20 flex flex-col items-center justify-center gap-2"
              onClick={() => window.location.href = '#launchpad'}
            >
              <Rocket className="w-6 h-6 text-primary" />
              <span className="text-sm font-medium">Launch Token</span>
            </Button>
            <Button 
              variant="outline" 
              className="h-20 flex flex-col items-center justify-center gap-2"
              onClick={() => window.location.href = '#trading'}
            >
              <TrendingUp className="w-6 h-6 text-secondary" />
              <span className="text-sm font-medium">Trade Tokens</span>
            </Button>
            <Button 
              variant="outline" 
              className="h-20 flex flex-col items-center justify-center gap-2"
              onClick={() => window.open(`${getNetworkConfig(isMainnet).explorerUrl}/address/${userAddress}`, '_blank')}
            >
              <ExternalLink className="w-6 h-6 text-accent" />
              <span className="text-sm font-medium">View on Explorer</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tokens */}
      <Card className="glass-card shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-primary" />
            My Tokens
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="launched" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="launched">
                <Rocket className="w-4 h-4 mr-1" />
                Launched ({launchedTokens.length})
              </TabsTrigger>
              <TabsTrigger value="owned">
                <ShoppingCart className="w-4 h-4 mr-1" />
                Owned ({ownedTokens.length})
              </TabsTrigger>
              <TabsTrigger value="all">
                <PieChart className="w-4 h-4 mr-1" />
                All ({userTokens.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="launched" className="space-y-4">
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-primary mr-2" />
                  <span>Loading launched tokens...</span>
                </div>
              ) : launchedTokens.length === 0 ? (
                <div className="text-center py-8">
                  <Rocket className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-muted-foreground mb-2">No Tokens Launched</h3>
                  <p className="text-muted-foreground">Head to the Launch page to create your first token!</p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {launchedTokens.map(token => renderTokenCard(token))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="owned" className="space-y-4">
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-primary mr-2" />
                  <span>Loading owned tokens...</span>
                </div>
              ) : ownedTokens.length === 0 ? (
                <div className="text-center py-8">
                  <ShoppingCart className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-muted-foreground mb-2">No Tokens Owned</h3>
                  <p className="text-muted-foreground">Visit the Trading page to buy some tokens!</p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {ownedTokens.map(token => renderTokenCard(token))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="all" className="space-y-4">
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-primary mr-2" />
                  <span>Loading portfolio...</span>
                </div>
              ) : userTokens.length === 0 ? (
                <div className="text-center py-8">
                  <PieChart className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-muted-foreground mb-2">No Token Activity</h3>
                  <p className="text-muted-foreground">Launch or buy tokens to build your portfolio!</p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {userTokens.map(token => renderTokenCard(token))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};
