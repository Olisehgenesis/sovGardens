import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Rocket, 
  TrendingUp, 
  DollarSign, 
  Lock,
  Users,
  Shield,
  Zap,
  Target,
  BarChart3,
  Coins,
  ArrowUpRight,
  ArrowDownLeft,
  Clock,
  Sparkles,
  BookOpen,
  Calculator,
  Wallet,
  Globe,
  ChevronRight,
  Play,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Info
} from 'lucide-react';

interface DocsViewProps {
  isMainnet?: boolean;
}

export const DocsView: React.FC<DocsViewProps> = ({ isMainnet = false }) => {
  const [activeSection, setActiveSection] = useState('overview');

  const AnimatedIcon: React.FC<{ icon: any; className?: string; delay?: number }> = ({ 
    icon: Icon, 
    className = "w-8 h-8", 
    delay = 0 
  }) => (
    <div 
      className={`animate-pulse`}
      style={{ animationDelay: `${delay}ms`, animationDuration: '2s' }}
    >
      <Icon className={`${className} text-primary transition-all duration-300 hover:scale-110 hover:text-secondary`} />
    </div>
  );

  const StepCard: React.FC<{ 
    step: number; 
    title: string; 
    description: string; 
    icon: any;
    delay?: number;
  }> = ({ step, title, description, icon: Icon, delay = 0 }) => (
    <Card className="glass-card hover:shadow-primary/20 transition-all duration-300 hover:-translate-y-1">
      <CardContent className="p-6">
        <div className="flex items-start space-x-4">
          <div className="flex-shrink-0">
            <div className="w-12 h-12 bg-gradient-to-r from-primary to-secondary rounded-full flex items-center justify-center text-sand font-mono font-bold text-lg">
              {step}
            </div>
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <AnimatedIcon icon={Icon} className="w-5 h-5" delay={delay} />
              <h3 className="font-mono font-bold text-charcoal">{title}</h3>
            </div>
            <p className="text-charcoal/70 font-mono text-sm leading-relaxed">{description}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const FeatureCard: React.FC<{
    title: string;
    description: string;
    icon: any;
    color: 'primary' | 'secondary' | 'charcoal';
  }> = ({ title, description, icon: Icon, color }) => (
    <Card className="glass-card hover:shadow-primary/20 transition-all duration-300 hover:-translate-y-1 group">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg bg-${color}/10 group-hover:bg-${color}/20 transition-colors`}>
            <Icon className={`w-6 h-6 text-${color}`} />
          </div>
          <CardTitle className="font-mono text-charcoal">{title}</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-charcoal/70 font-mono text-sm leading-relaxed">{description}</p>
      </CardContent>
    </Card>
  );

  const sections = [
    { id: 'overview', label: 'Overview', icon: BookOpen },
    { id: 'how-it-works', label: 'How It Works', icon: Zap },
    { id: 'bonding-curves', label: 'Bonding Curves', icon: BarChart3 },
    { id: 'launch-guide', label: 'Launch Guide', icon: Rocket },
    { id: 'trading', label: 'Trading', icon: TrendingUp },
    { id: 'fees', label: 'Fees & Security', icon: Shield }
  ];

  return (
    <div className="min-h-screen bg-sand">
      <div className="container mx-auto px-6 py-12 max-w-6xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-4 mb-4">
            <AnimatedIcon icon={BookOpen} className="w-12 h-12" />
            <h1 className="text-5xl font-mono font-bold text-charcoal">LYFTED DOCS</h1>
          </div>
          <p className="text-charcoal/70 font-mono text-lg max-w-2xl mx-auto leading-relaxed">
            Learn how to launch, trade, and profit with bonding curve tokens on Celo
          </p>
          <div className="flex items-center justify-center gap-2 mt-4">
            <Badge className="bg-primary/10 text-primary border-primary/20 font-mono">
              {isMainnet ? 'Celo Mainnet' : 'Celo Sepolia'}
            </Badge>
            <Badge className="bg-secondary/10 text-secondary border-secondary/20 font-mono">
              DeFi Protocol
            </Badge>
          </div>
        </div>

        {/* Navigation */}
        <div className="mb-8">
          <Card className="glass-card">
            <CardContent className="p-4">
              <div className="flex flex-wrap gap-2">
                {sections.map((section) => {
                  const Icon = section.icon;
                  return (
                    <button
                      key={section.id}
                      onClick={() => setActiveSection(section.id)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg font-mono text-sm transition-all duration-200 ${
                        activeSection === section.id
                          ? 'bg-primary text-sand shadow-primary/20'
                          : 'hover:bg-primary/10 text-charcoal/70 hover:text-primary'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {section.label}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Content */}
        <div className="space-y-8">
          {/* Overview */}
          {activeSection === 'overview' && (
            <div className="space-y-8">
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 font-mono text-2xl">
                    <AnimatedIcon icon={Sparkles} />
                    What is LYFTED?
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-charcoal/80 font-mono text-lg leading-relaxed mb-6">
                    LYFTED is a decentralized token launch platform that uses bonding curves to create fair, 
                    transparent token distribution. Launch your token, watch it grow, and trade with confidence.
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <FeatureCard 
                      title="Fair Launch"
                      description="No pre-sales or insider allocations. Everyone gets the same price based on supply."
                      icon={Target}
                      color="primary"
                    />
                    <FeatureCard 
                      title="Instant Liquidity"
                      description="Bonding curves provide immediate liquidity without waiting for exchanges."
                      icon={Zap}
                      color="secondary"
                    />
                    <FeatureCard 
                      title="Anti-Rug Protection"
                      description="Liquidity is automatically locked and fees are distributed transparently."
                      icon={Shield}
                      color="charcoal"
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* How It Works */}
          {activeSection === 'how-it-works' && (
            <div className="space-y-8">
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 font-mono text-2xl">
                    <AnimatedIcon icon={Zap} />
                    How LYFTED Works
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <StepCard 
                      step={1}
                      title="Create Token"
                      description="Launch your token with custom parameters: name, symbol, bonding curve settings, and fee structure."
                      icon={Rocket}
                      delay={200}
                    />
                    <StepCard 
                      step={2}
                      title="Set Pricing"
                      description="Choose start price and slope. Price increases automatically as more tokens are minted."
                      icon={Calculator}
                      delay={400}
                    />
                    <StepCard 
                      step={3}
                      title="Trading Begins"
                      description="Users can instantly buy/sell your tokens. Liquidity is locked for anti-rug protection."
                      icon={TrendingUp}
                      delay={600}
                    />
                    <StepCard 
                      step={4}
                      title="Earn Fees"
                      description="Receive creator fees on every trade while treasury and staking rewards are distributed."
                      icon={DollarSign}
                      delay={800}
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Bonding Curves */}
          {activeSection === 'bonding-curves' && (
            <div className="space-y-8">
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 font-mono text-2xl">
                    <AnimatedIcon icon={BarChart3} />
                    Understanding Bonding Curves
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div className="bg-charcoal/5 rounded-lg p-6">
                      <h3 className="font-mono font-bold text-charcoal text-lg mb-3">Mathematical Formula</h3>
                      <div className="font-mono text-primary text-lg bg-sand/50 p-4 rounded border-l-4 border-primary">
                        price = start_price + slope × total_supply
                      </div>
                      <div className="font-mono text-secondary text-lg bg-sand/50 p-4 rounded border-l-4 border-secondary mt-2">
                        cost = start_price × n + 0.5 × slope × (supply_after² - supply_before²)
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div className="flex items-center gap-2">
                          <ArrowUpRight className="w-5 h-5 text-primary" />
                          <h4 className="font-mono font-bold text-charcoal">Buying Tokens</h4>
                        </div>
                        <ul className="space-y-2 text-charcoal/70 font-mono text-sm">
                          <li className="flex items-start gap-2">
                            <CheckCircle className="w-4 h-4 text-primary mt-0.5" />
                            Price increases with each purchase
                          </li>
                          <li className="flex items-start gap-2">
                            <CheckCircle className="w-4 h-4 text-primary mt-0.5" />
                            Early buyers get better prices
                          </li>
                          <li className="flex items-start gap-2">
                            <CheckCircle className="w-4 h-4 text-primary mt-0.5" />
                            No slippage limits or MEV
                          </li>
                        </ul>
                      </div>

                      <div className="space-y-4">
                        <div className="flex items-center gap-2">
                          <ArrowDownLeft className="w-5 h-5 text-secondary" />
                          <h4 className="font-mono font-bold text-charcoal">Selling Tokens</h4>
                        </div>
                        <ul className="space-y-2 text-charcoal/70 font-mono text-sm">
                          <li className="flex items-start gap-2">
                            <Info className="w-4 h-4 text-secondary mt-0.5" />
                            Price decreases with each sale
                          </li>
                          <li className="flex items-start gap-2">
                            <Info className="w-4 h-4 text-secondary mt-0.5" />
                            1% sell fee prevents arbitrage
                          </li>
                          <li className="flex items-start gap-2">
                            <Info className="w-4 h-4 text-secondary mt-0.5" />
                            Instant liquidity always available
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Launch Guide */}
          {activeSection === 'launch-guide' && (
            <div className="space-y-8">
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 font-mono text-2xl">
                    <AnimatedIcon icon={Rocket} />
                    Token Launch Guide
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <h3 className="font-mono font-bold text-charcoal text-lg">Required Information</h3>
                        <ul className="space-y-3 text-charcoal/70 font-mono text-sm">
                          <li className="flex items-start gap-3">
                            <Badge className="bg-primary/10 text-primary font-mono">Name</Badge>
                            <span>Your token's full name (e.g., "My Awesome Token")</span>
                          </li>
                          <li className="flex items-start gap-3">
                            <Badge className="bg-primary/10 text-primary font-mono">Symbol</Badge>
                            <span>3-5 letter ticker (e.g., "MAT")</span>
                          </li>
                          <li className="flex items-start gap-3">
                            <Badge className="bg-secondary/10 text-secondary font-mono">Base Token</Badge>
                            <span>CELO, cUSD, cEUR, or other supported asset</span>
                          </li>
                          <li className="flex items-start gap-3">
                            <Badge className="bg-secondary/10 text-secondary font-mono">Start Price</Badge>
                            <span>Initial price per token (e.g., 0.001)</span>
                          </li>
                        </ul>
                      </div>

                      <div className="space-y-4">
                        <h3 className="font-mono font-bold text-charcoal text-lg">Advanced Settings</h3>
                        <ul className="space-y-3 text-charcoal/70 font-mono text-sm">
                          <li className="flex items-start gap-3">
                            <Badge className="bg-charcoal/10 text-charcoal font-mono">Slope</Badge>
                            <span>How fast price increases (e.g., 0.00001)</span>
                          </li>
                          <li className="flex items-start gap-3">
                            <Badge className="bg-charcoal/10 text-charcoal font-mono">Max Supply</Badge>
                            <span>Token cap or unlimited</span>
                          </li>
                          <li className="flex items-start gap-3">
                            <Badge className="bg-charcoal/10 text-charcoal font-mono">Creator Fee</Badge>
                            <span>Your earnings per trade (0-10%)</span>
                          </li>
                          <li className="flex items-start gap-3">
                            <Badge className="bg-charcoal/10 text-charcoal font-mono">Lock Period</Badge>
                            <span>Liquidity lock duration</span>
                          </li>
                        </ul>
                      </div>
                    </div>

                    <div className="bg-primary/5 border border-primary/20 rounded-lg p-6">
                      <div className="flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-primary mt-0.5" />
                        <div>
                          <h4 className="font-mono font-bold text-primary mb-2">Pro Tips</h4>
                          <ul className="space-y-1 text-charcoal/70 font-mono text-sm">
                            <li>• Start with conservative pricing to attract early buyers</li>
                            <li>• Higher creator fees = less attractive to traders</li>
                            <li>• Lock liquidity for at least 30 days for trust</li>
                            <li>• Choose base tokens your community prefers</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Trading */}
          {activeSection === 'trading' && (
            <div className="space-y-8">
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 font-mono text-2xl">
                    <AnimatedIcon icon={TrendingUp} />
                    Trading on LYFTED
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <Tabs defaultValue="buy" className="w-full">
                      <TabsList className="grid w-full grid-cols-2 bg-sand/50">
                        <TabsTrigger value="buy" className="font-mono">
                          <ArrowUpRight className="w-4 h-4 mr-2" />
                          Buying
                        </TabsTrigger>
                        <TabsTrigger value="sell" className="font-mono">
                          <ArrowDownLeft className="w-4 h-4 mr-2" />
                          Selling
                        </TabsTrigger>
                      </TabsList>

                      <TabsContent value="buy" className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-4">
                            <h3 className="font-mono font-bold text-charcoal">How to Buy</h3>
                            <div className="space-y-3">
                              <StepCard 
                                step={1}
                                title="Connect Wallet"
                                description="Connect your Celo wallet (MetaMask, Valora, etc.)"
                                icon={Wallet}
                              />
                              <StepCard 
                                step={2}
                                title="Select Token"
                                description="Browse and choose the token you want to buy"
                                icon={Target}
                              />
                              <StepCard 
                                step={3}
                                title="Enter Amount"
                                description="Specify how many tokens to purchase"
                                icon={Calculator}
                              />
                              <StepCard 
                                step={4}
                                title="Confirm Trade"
                                description="Review cost and confirm the transaction"
                                icon={CheckCircle}
                              />
                            </div>
                          </div>

                          <div className="bg-primary/5 border border-primary/20 rounded-lg p-6">
                            <h4 className="font-mono font-bold text-primary mb-4">Buying Benefits</h4>
                            <ul className="space-y-2 text-charcoal/70 font-mono text-sm">
                              <li className="flex items-center gap-2">
                                <Zap className="w-4 h-4 text-primary" />
                                Instant execution, no waiting
                              </li>
                              <li className="flex items-center gap-2">
                                <Shield className="w-4 h-4 text-primary" />
                                Fair pricing for everyone
                              </li>
                              <li className="flex items-center gap-2">
                                <TrendingUp className="w-4 h-4 text-primary" />
                                Early buyers get best prices
                              </li>
                              <li className="flex items-center gap-2">
                                <Users className="w-4 h-4 text-primary" />
                                Support your favorite projects
                              </li>
                            </ul>
                          </div>
                        </div>
                      </TabsContent>

                      <TabsContent value="sell" className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-4">
                            <h3 className="font-mono font-bold text-charcoal">How to Sell</h3>
                            <div className="space-y-3">
                              <StepCard 
                                step={1}
                                title="Choose Token"
                                description="Select from your token portfolio"
                                icon={Coins}
                              />
                              <StepCard 
                                step={2}
                                title="Set Amount"
                                description="Enter how many tokens to sell"
                                icon={Calculator}
                              />
                              <StepCard 
                                step={3}
                                title="Check Payout"
                                description="Review the base token amount you'll receive"
                                icon={DollarSign}
                              />
                              <StepCard 
                                step={4}
                                title="Execute Sale"
                                description="Confirm and complete the transaction"
                                icon={CheckCircle}
                              />
                            </div>
                          </div>

                          <div className="bg-secondary/5 border border-secondary/20 rounded-lg p-6">
                            <h4 className="font-mono font-bold text-secondary mb-4">Selling Notes</h4>
                            <ul className="space-y-2 text-charcoal/70 font-mono text-sm">
                              <li className="flex items-center gap-2">
                                <RefreshCw className="w-4 h-4 text-secondary" />
                                Instant liquidity available
                              </li>
                              <li className="flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 text-secondary" />
                                1% sell fee applied
                              </li>
                              <li className="flex items-center gap-2">
                                <BarChart3 className="w-4 h-4 text-secondary" />
                                Price decreases with sales
                              </li>
                              <li className="flex items-center gap-2">
                                <Clock className="w-4 h-4 text-secondary" />
                                No lock-up periods
                              </li>
                            </ul>
                          </div>
                        </div>
                      </TabsContent>
                    </Tabs>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Fees & Security */}
          {activeSection === 'fees' && (
            <div className="space-y-8">
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 font-mono text-2xl">
                    <AnimatedIcon icon={Shield} />
                    Fees & Security
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <h3 className="font-mono font-bold text-charcoal text-lg flex items-center gap-2">
                          <DollarSign className="w-5 h-5 text-primary" />
                          Fee Structure
                        </h3>
                        <div className="space-y-3">
                          <div className="flex justify-between items-center p-3 bg-primary/5 rounded-lg">
                            <span className="font-mono text-charcoal">Treasury Fee</span>
                            <Badge className="bg-primary/10 text-primary font-mono">0-5%</Badge>
                          </div>
                          <div className="flex justify-between items-center p-3 bg-secondary/5 rounded-lg">
                            <span className="font-mono text-charcoal">Creator Fee</span>
                            <Badge className="bg-secondary/10 text-secondary font-mono">0-10%</Badge>
                          </div>
                          <div className="flex justify-between items-center p-3 bg-charcoal/5 rounded-lg">
                            <span className="font-mono text-charcoal">Staking Rewards</span>
                            <Badge className="bg-charcoal/10 text-charcoal font-mono">0-5%</Badge>
                          </div>
                          <div className="flex justify-between items-center p-3 bg-sand border border-primary/20 rounded-lg">
                            <span className="font-mono text-charcoal">Total Max</span>
                            <Badge className="bg-primary text-sand font-mono">10%</Badge>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <h3 className="font-mono font-bold text-charcoal text-lg flex items-center gap-2">
                          <Lock className="w-5 h-5 text-secondary" />
                          Security Features
                        </h3>
                        <ul className="space-y-3 text-charcoal/70 font-mono text-sm">
                          <li className="flex items-start gap-3">
                            <CheckCircle className="w-4 h-4 text-primary mt-0.5" />
                            <div>
                              <span className="font-bold">Liquidity Lock</span><br/>
                              Creator liquidity locked 24hr-1yr
                            </div>
                          </li>
                          <li className="flex items-start gap-3">
                            <CheckCircle className="w-4 h-4 text-primary mt-0.5" />
                            <div>
                              <span className="font-bold">Transparent Fees</span><br/>
                              All fees visible and immutable
                            </div>
                          </li>
                          <li className="flex items-start gap-3">
                            <CheckCircle className="w-4 h-4 text-primary mt-0.5" />
                            <div>
                              <span className="font-bold">Audited Contracts</span><br/>
                              Battle-tested smart contracts
                            </div>
                          </li>
                          <li className="flex items-start gap-3">
                            <CheckCircle className="w-4 h-4 text-primary mt-0.5" />
                            <div>
                              <span className="font-bold">No Rug Pulls</span><br/>
                              Liquidity cannot be withdrawn early
                            </div>
                          </li>
                        </ul>
                      </div>
                    </div>

                    <div className="bg-charcoal/5 border border-charcoal/20 rounded-lg p-6">
                      <h4 className="font-mono font-bold text-charcoal mb-3 flex items-center gap-2">
                        <Globe className="w-5 h-5" />
                        Supported Networks
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="flex items-center gap-3 p-3 bg-sand rounded-lg">
                          <div className="w-3 h-3 bg-primary rounded-full"></div>
                          <div>
                            <span className="font-mono font-bold text-charcoal">Celo Mainnet</span>
                            <p className="text-xs font-mono text-charcoal/60">Production environment</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 p-3 bg-sand rounded-lg">
                          <div className="w-3 h-3 bg-secondary rounded-full"></div>
                          <div>
                            <span className="font-mono font-bold text-charcoal">Celo Sepolia</span>
                            <p className="text-xs font-mono text-charcoal/60">Testing environment</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* Footer CTA */}
        <div className="mt-16 text-center">
          <Card className="glass-card">
            <CardContent className="p-8">
              <div className="max-w-2xl mx-auto">
                <div className="flex items-center justify-center gap-4 mb-4">
                  <AnimatedIcon icon={Rocket} className="w-8 h-8" />
                  <h3 className="font-mono font-bold text-2xl text-charcoal">Ready to Launch?</h3>
                </div>
                <p className="font-mono text-charcoal/70 text-lg mb-6">
                  Start your token journey today with LYFTED's fair launch platform
                </p>
                <div className="flex items-center justify-center gap-4">
                  <Badge className="bg-primary/10 text-primary font-mono px-4 py-2">
                    Fair Launch
                  </Badge>
                  <Badge className="bg-secondary/10 text-secondary font-mono px-4 py-2">
                    Instant Liquidity
                  </Badge>
                  <Badge className="bg-charcoal/10 text-charcoal font-mono px-4 py-2">
                    Anti-Rug Protection
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
