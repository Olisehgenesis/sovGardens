import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { 
  Wallet, 
  Rocket, 
  TrendingUp, 
  Settings, 
  Shield,
  User,
  Network,
 BookOpen
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface HeaderProps {
  currentView: string;
  onViewChange: (view: string) => void;
  userRole: string;
  walletState: {
    account: string;
    balance: string;
    isConnecting: boolean;
    currentNetwork: string;
  };
  onConnect: () => void;
  onDisconnect: () => void;
  isMainnet: boolean;
  onNetworkSwitch: (isMainnet: boolean) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onViewChange,
  userRole,
  walletState,
  onConnect,
  onDisconnect,
  isMainnet,
  onNetworkSwitch
}) => {
  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const getNavItems = () => {
    const baseItems = [
      { id: 'launchpad', label: 'Launch', icon: Rocket },
      { id: 'trading', label: 'Trade', icon: TrendingUp },
      { id: 'docs', label: 'Docs', icon: BookOpen }
    ];

    // Only show Profile when wallet is connected
    if (walletState.account) {
      baseItems.push({ id: 'profile', label: 'Profile', icon: User });
    }

    if (userRole === 'admin' || userRole === 'super_admin') {
      baseItems.push({ id: 'admin', label: 'Admin', icon: Settings });
    }

    if (userRole === 'super_admin') {
      baseItems.push({ id: 'super-admin', label: 'Super', icon: Shield });
    }

    return baseItems;
  };

  return (
    <div className="glass-card border-b shadow-card sticky top-0 z-50">
      <div className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-primary rounded-xl flex items-center justify-center shadow-primary">
                <Rocket className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-primary tracking-tight">LYFTED</h1>
                <div className="text-xs text-muted-foreground -mt-1">Launch • Trade • Profit</div>
              </div>
            </div>

            {/* Network Switch */}
            <div className="flex items-center space-x-2 glass-card rounded-xl px-4 py-2 border">
              <Label htmlFor="network-switch" className="text-sm font-semibold">
                {isMainnet ? 'Mainnet' : 'Sepolia'}
              </Label>
              <Switch
                id="network-switch"
                checked={isMainnet}
                onCheckedChange={onNetworkSwitch}
              />
              <Network className="w-4 h-4 text-primary" />
            </div>
          </div>

          {/* Navigation */}
          <div className="flex items-center space-x-2">
            {getNavItems().map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              
              return (
                <Button
                  key={item.id}
                  variant={isActive ? "default" : "outline"}
                  size="sm"
                  onClick={() => onViewChange(item.id)}
                  className={`btn-lyfted font-semibold ${
                    isActive 
                      ? "bg-gradient-primary text-white shadow-primary" 
                      : "hover:bg-primary/5 border-primary/20"
                  }`}
                >
                  <Icon className="w-4 h-4 mr-1" />
                  {item.label}
                </Button>
              );
            })}
          </div>

          {/* Wallet */}
          {walletState.account ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="glass-card border-primary/20 btn-lyfted">
                  <Wallet className="w-4 h-4 mr-2 text-primary" />
                  <div className="text-left">
                    <div className="text-sm font-bold">{formatAddress(walletState.account)}</div>
                    <div className="text-xs text-muted-foreground">
                      {walletState.balance} CELO • {isMainnet ? 'Mainnet' : 'Sepolia'}
                    </div>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={onDisconnect} className="text-destructive cursor-pointer">
                  Disconnect
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button 
              onClick={onConnect} 
              disabled={walletState.isConnecting}
              className="bg-gradient-primary btn-lyfted font-bold shadow-primary"
            >
              <Wallet className="w-4 h-4 mr-2" />
              {walletState.isConnecting ? 'Connecting...' : 'Connect'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
