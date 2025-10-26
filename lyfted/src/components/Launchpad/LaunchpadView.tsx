import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { 
  Rocket, 
  DollarSign, 
  Lock,
  Info,
  BarChart3,
  Zap,
  ArrowRight
} from 'lucide-react';
import { LOCK_PERIODS, getAvailableTokens } from '@/lib/constants';
import { getContractAddresses } from '@/contracts/address';
import { ContractTransactionService, type LaunchParams } from '@/lib/contractTransactions';

interface LaunchpadViewProps {
  isMainnet?: boolean;
  walletConnected?: boolean;
  userAddress?: string;
}

export const LaunchpadView: React.FC<LaunchpadViewProps> = ({ 
  isMainnet = false, 
  walletConnected = false,
  userAddress = ''
}) => {
  const { toast } = useToast();
  const contractServiceRef = useRef<ContractTransactionService | null>(null);

  const [launchParams, setLaunchParams] = useState<LaunchParams>({
    name: '',
    symbol: '',
    baseToken: '',
    startPrice: '0.01',        // Better: 0.01 base tokens per token
    slope: '0.001',           // Better: 0.001 base tokens increase per token
    maxSupply: '1000000',     // Better: 1M tokens for better distribution
    treasuryPct: 2,
    creatorPct: 3,
    stakingRewardsPct: 0,
    stakingPoolId: 0,
    liquidityLockPeriod: LOCK_PERIODS.STANDARD,
    creator: userAddress,
    uncapped: false
  });

  const [isLoading, setIsLoading] = useState(false);
  const [selectedBaseTokenInfo, setSelectedBaseTokenInfo] = useState<any>(null);

  useEffect(() => {
    contractServiceRef.current = new ContractTransactionService(isMainnet);
     
    // Set default base token - CELO
    const tokens = getAvailableTokens(isMainnet);
    const celoToken = Object.values(tokens).find(t => t.symbol === 'CELO');
    if (celoToken) {
      setLaunchParams(prev => ({ ...prev, baseToken: celoToken.address }));
      setSelectedBaseTokenInfo(celoToken);
    }
  }, [isMainnet]);

  useEffect(() => {
    if (userAddress) {
      setLaunchParams(prev => ({ ...prev, creator: userAddress }));
    }
  }, [userAddress]);

  const handleBaseTokenChange = (tokenAddress: string) => {
    const tokens = getAvailableTokens(isMainnet);
    const tokenInfo = Object.values(tokens).find(t => t.address === tokenAddress);
    setSelectedBaseTokenInfo(tokenInfo);
    setLaunchParams(prev => ({ ...prev, baseToken: tokenAddress }));
  };

  const handleLaunch = async () => {
    if (!walletConnected) {
      toast({
        title: "Connect Wallet",
        description: "Please connect your wallet to launch a token"
      });
      return;
    }

    if (!launchParams.name || !launchParams.symbol || !launchParams.baseToken) {
      toast({
        title: "Missing Info",
        description: "Please fill in all required fields"
      });
      return;
    }

    setIsLoading(true);
    try {
      const contractService = contractServiceRef.current;
      if (!contractService) throw new Error('Contract service not initialized');

      await contractService.connectWallet();
      const result = await contractService.createLaunch(launchParams);

      if (result.success) {
        toast({
          title: "Token Launched! 🚀",
          description: `${launchParams.symbol} bonding curve token is now live on ${selectedBaseTokenInfo?.symbol || 'base token'}`
        });
        
        setLaunchParams(prev => ({
          ...prev,
          name: '',
          symbol: ''
        }));
      } else {
        toast({
          title: "Launch Failed",
          description: result.error || "Something went wrong"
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

  const availableTokens = getAvailableTokens(isMainnet);

  return (
    <div className="container mx-auto px-6 py-12 max-w-4xl">
      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-primary mb-4">Launch Bonding Curve Token</h1>
        <p className="text-muted-foreground text-lg mb-6">
          Create tokens backed by {isMainnet ? 'Celo Mainnet' : 'Celo Sepolia'} assets with automatic pricing
        </p>
        
        {/* Bonding Curve Info */}
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" className="btn-lyfted">
              <Info className="w-4 h-4 mr-2" />
              How Bonding Curves Work
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-primary" />
                Understanding Bonding Curves
              </DialogTitle>
              <DialogDescription asChild>
                <div className="space-y-4 text-left">
                  <p className="text-charcoal">
                    Bonding curves create automatic market makers for your tokens using mathematical formulas.
                  </p>
                  
                  <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
                    <h4 className="font-mono font-bold text-primary mb-2">Price Formula</h4>
                    <code className="text-sm font-mono">
                      price = startPrice + slope × totalSupply
                    </code>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Zap className="w-4 h-4 text-primary" />
                        <strong>Benefits</strong>
                      </div>
                      <ul className="text-sm space-y-1 ml-6">
                        <li>• Instant liquidity from launch</li>
                        <li>• Fair price discovery</li>
                        <li>• No rug pull risk</li>
                        <li>• Early supporters get better prices</li>
                      </ul>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <ArrowRight className="w-4 h-4 text-secondary" />
                        <strong>How It Works</strong>
                      </div>
                      <ul className="text-sm space-y-1 ml-6">
                        <li>• Price increases with each purchase</li>
                        <li>• Backed by base token reserves</li>
                        <li>• Can sell back at any time</li>
                        <li>• Liquidity locked for safety</li>
                      </ul>
                    </div>
                  </div>

                  <div className="bg-accent/5 border border-accent/20 rounded-lg p-4">
                    <p className="text-sm">
                      <strong>Example:</strong> If you launch a token backed by cUSD with start price 0.001 and slope 0.0001, 
                      the first token costs 0.001 cUSD, the 100th costs ~0.011 cUSD, and the 1000th costs ~0.101 cUSD.
                    </p>
                  </div>
                </div>
              </DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form */}
        <div className="lg:col-span-2 space-y-6">
          {/* Token Info */}
          <Card className="glass-card shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Rocket className="w-5 h-5 text-primary" />
                Token Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Token Name</Label>
                  <Input
                    id="name"
                    placeholder="My Awesome Token"
                    value={launchParams.name}
                    onChange={(e) => setLaunchParams(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="symbol">Symbol</Label>
                  <Input
                    id="symbol"
                    placeholder="MAT"
                    value={launchParams.symbol}
                    onChange={(e) => setLaunchParams(prev => ({ ...prev, symbol: e.target.value }))}
                  />
                </div>
              </div>

              {/* Base Token Selection */}
              <div>
                <Label>Base Token (What backs your token)</Label>
                <Select value={launchParams.baseToken} onValueChange={handleBaseTokenChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select base token" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(availableTokens).map(([key, token]) => (
                      <SelectItem key={key} value={token.address}>
                        <div className="flex items-center gap-2">
                          <Badge 
                            variant="outline" 
                            className={`text-xs ${
                              token.category === 'stable' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                              token.category === 'native' ? 'bg-accent/10 text-accent border-accent/20' :
                              'bg-purple-50 text-purple-700 border-purple-200'
                            }`}
                          >
                            {token.symbol}
                          </Badge>
                          <span>{token.name}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedBaseTokenInfo && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Your token will be priced and traded in {selectedBaseTokenInfo.symbol}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Bonding Curve Setup */}
          <Card className="glass-card shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-secondary" />
                Bonding Curve Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Parameter Guidance */}
              <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="text-sm font-medium text-blue-900 mb-2">💡 Bonding Curve Parameter Guide</h4>
                <div className="text-xs text-blue-800 space-y-1">
                  <p><strong>Start Price:</strong> 0.001-0.1 {selectedBaseTokenInfo?.symbol || 'TOKEN'} recommended</p>
                  <p><strong>Slope:</strong> 0.0001-0.01 {selectedBaseTokenInfo?.symbol || 'TOKEN'} recommended</p>
                  <p><strong>Higher values = faster price increases, lower values = gradual growth</strong></p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="startPrice">Start Price ({selectedBaseTokenInfo?.symbol || 'TOKEN'})</Label>
                  <Input
                    id="startPrice"
                    type="number"
                    step="0.001"
                    min="0.001"
                    max="1"
                    value={launchParams.startPrice}
                    onChange={(e) => setLaunchParams(prev => ({ ...prev, startPrice: e.target.value }))}
                  />
                  <p className="text-xs text-muted-foreground">
                    Price of the first token. Higher = more expensive early, Lower = cheaper early but faster growth
                  </p>
                </div>
                <div>
                  <Label htmlFor="slope">Price Increase Rate</Label>
                  <Input
                    id="slope"
                    type="number"
                    step="0.0001"
                    min="0.0001"
                    max="0.1"
                    value={launchParams.slope}
                    onChange={(e) => setLaunchParams(prev => ({ ...prev, slope: e.target.value }))}
                  />
                  <p className="text-xs text-muted-foreground">
                    How fast price increases per token. Higher = aggressive growth, Lower = gradual growth
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <div className="flex-1">
                  <Label htmlFor="maxSupply">Maximum Supply</Label>
                  <Input
                    id="maxSupply"
                    type="number"
                    value={launchParams.maxSupply}
                    onChange={(e) => setLaunchParams(prev => ({ ...prev, maxSupply: e.target.value }))}
                    disabled={launchParams.uncapped}
                  />
                </div>
                <div className="flex items-center space-x-2 pt-6">
                  <Switch
                    id="uncapped"
                    checked={launchParams.uncapped}
                    onCheckedChange={(checked) => setLaunchParams(prev => ({ ...prev, uncapped: checked }))}
                  />
                  <Label htmlFor="uncapped">Unlimited</Label>
                </div>
              </div>

              {/* Price Simulation */}
              <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                <h4 className="text-sm font-medium text-green-900 mb-2">📈 Price Simulation</h4>
                <div className="text-xs text-green-800 space-y-1">
                  <p><strong>First 100 tokens:</strong> {parseFloat(launchParams.startPrice).toFixed(4)} - {((parseFloat(launchParams.startPrice) + parseFloat(launchParams.slope) * 100)).toFixed(4)} {selectedBaseTokenInfo?.symbol || 'TOKEN'}</p>
                  <p><strong>First 1000 tokens:</strong> {parseFloat(launchParams.startPrice).toFixed(4)} - {((parseFloat(launchParams.startPrice) + parseFloat(launchParams.slope) * 1000)).toFixed(4)} {selectedBaseTokenInfo?.symbol || 'TOKEN'}</p>
                  <p><strong>Cost for 10 tokens:</strong> ~{((parseFloat(launchParams.startPrice) * 10) + (parseFloat(launchParams.slope) * 10 * 10 / 2)).toFixed(4)} {selectedBaseTokenInfo?.symbol || 'TOKEN'}</p>
                </div>
              </div>

              {/* Parameter Presets */}
              <div className="mt-4">
                <Label className="text-sm font-medium mb-2 block">🚀 Quick Presets</Label>
                <div className="grid grid-cols-3 gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setLaunchParams(prev => ({ 
                      ...prev, 
                      startPrice: '0.001', 
                      slope: '0.0001',
                      maxSupply: '10000000'
                    }))}
                    className="text-xs"
                  >
                    Conservative
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setLaunchParams(prev => ({ 
                      ...prev, 
                      startPrice: '0.01', 
                      slope: '0.001',
                      maxSupply: '1000000'
                    }))}
                    className="text-xs"
                  >
                    Balanced
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setLaunchParams(prev => ({ 
                      ...prev, 
                      startPrice: '0.1', 
                      slope: '0.01',
                      maxSupply: '100000'
                    }))}
                    className="text-xs"
                  >
                    Aggressive
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Conservative = gradual growth, Balanced = moderate growth, Aggressive = fast growth
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Fees & Lock */}
          <Card className="glass-card shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-accent" />
                Fees & Security
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="treasuryPct">Treasury % (0-5)</Label>
                  <Input
                    id="treasuryPct"
                    type="number"
                    min="0"
                    max="5"
                    value={launchParams.treasuryPct}
                    onChange={(e) => setLaunchParams(prev => ({ ...prev, treasuryPct: parseInt(e.target.value) || 0 }))}
                  />
                </div>
                <div>
                  <Label htmlFor="creatorPct">Creator % (0-10)</Label>
                  <Input
                    id="creatorPct"
                    type="number"
                    min="0"
                    max="10"
                    value={launchParams.creatorPct}
                    onChange={(e) => setLaunchParams(prev => ({ ...prev, creatorPct: parseInt(e.target.value) || 0 }))}
                  />
                </div>
                <div>
                  <Label htmlFor="stakingRewardsPct">Staking % (0-5)</Label>
                  <Input
                    id="stakingRewardsPct"
                    type="number"
                    min="0"
                    max="5"
                    value={launchParams.stakingRewardsPct}
                    onChange={(e) => setLaunchParams(prev => ({ ...prev, stakingRewardsPct: parseInt(e.target.value) || 0 }))}
                  />
                </div>
              </div>

              <div>
                <Label>Liquidity Lock Period</Label>
                <Select
                  value={launchParams.liquidityLockPeriod.toString()}
                  onValueChange={(value) => setLaunchParams(prev => ({ ...prev, liquidityLockPeriod: parseInt(value) }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={LOCK_PERIODS.MINIMUM.toString()}>24 Hours</SelectItem>
                    <SelectItem value={LOCK_PERIODS.STANDARD.toString()}>30 Days</SelectItem>
                    <SelectItem value={LOCK_PERIODS.EXTENDED.toString()}>90 Days</SelectItem>
                    <SelectItem value={LOCK_PERIODS.MAXIMUM.toString()}>1 Year</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Launch Summary */}
        <div className="space-y-6">
          <Card className="glass-card shadow-card">
            <CardHeader>
              <CardTitle>Launch Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Token:</span>
                  <span className="text-sm font-medium">{launchParams.name || 'Not set'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Symbol:</span>
                  <span className="text-sm font-medium">{launchParams.symbol || 'Not set'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Backed by:</span>
                  <span className="text-sm font-medium">
                    {selectedBaseTokenInfo ? selectedBaseTokenInfo.symbol : 'Select token'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Start Price:</span>
                  <span className="text-sm font-medium">
                    {launchParams.startPrice} {selectedBaseTokenInfo?.symbol || 'TOKEN'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Max Supply:</span>
                  <span className="text-sm font-medium">
                    {launchParams.uncapped ? 'Unlimited' : parseInt(launchParams.maxSupply).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Total Fees:</span>
                  <span className="text-sm font-medium">
                    {launchParams.treasuryPct + launchParams.creatorPct + launchParams.stakingRewardsPct}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Network:</span>
                  <Badge className={isMainnet ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'}>
                    {isMainnet ? 'Mainnet' : 'Sepolia'}
                  </Badge>
                </div>
              </div>

              <Button 
                onClick={handleLaunch}
                disabled={isLoading || !launchParams.name || !launchParams.symbol || !walletConnected}
                className="w-full bg-gradient-primary btn-lyfted"
                size="lg"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin mr-2" />
                    Launching...
                  </>
                ) : (
                  <>
                    <Rocket className="w-4 h-4 mr-2" />
                    Launch Bonding Curve Token
                  </>
                )}
              </Button>

              <div className="text-xs text-muted-foreground text-center">
                {walletConnected ? 
                  `Gas fees paid in ${isMainnet ? 'CELO' : 'Testnet CELO'}` : 
                  'Connect wallet to continue'
                }
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
