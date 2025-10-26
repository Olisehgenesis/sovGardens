import React, { useState, useEffect, useRef } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import { WalletService, type WalletState } from '@/lib/walletService';
import { ContractTransactionService } from '@/lib/contractTransactions';
import { useToast } from '@/hooks/use-toast';
import { Header } from '@/components/Layout/Header';
import { LaunchpadView } from '@/components/Launchpad/LaunchpadView';
import { TradingView } from '@/components/Trading/TradingView';
import { ProfileView } from '@/components/Profile/ProfileView';
import { DocsView } from '@/components/Docs/DocsView';
import { USER_ROLES } from '@/lib/constants';

const Home = () => {
    const { toast } = useToast();
    const walletServiceRef = useRef<WalletService | null>(null);
    const contractServiceRef = useRef<ContractTransactionService | null>(null);
    
    const [currentView, setCurrentView] = useState('launchpad');
    const [userRole, setUserRole] = useState(USER_ROLES.USER);
    const [isMainnet, setIsMainnet] = useState(true);
    
    const [walletState, setWalletState] = useState<WalletState>({
        account: '',
        currentNetwork: '',
        isConnecting: false,
        balance: '',
        isLoadingBalance: false
    });

    useEffect(() => {
        const walletService = new WalletService({
            onToast: (title: string, description: string) => {
                toast({ title, description });
            }
        }, isMainnet);

        const contractService = new ContractTransactionService(isMainnet);

        walletService.onStateUpdate(setWalletState);
        walletServiceRef.current = walletService;
        contractServiceRef.current = contractService;

        // Mock user role detection - replace with actual logic
        if (walletState.account) {
            // Check if user is admin/super_admin based on wallet address or contract call
            setUserRole(USER_ROLES.USER); // Default to user for now
        }

        return () => {
            walletService.destroy();
        };
    }, [toast, isMainnet]);

    const connectWallet = () => {
        walletServiceRef.current?.connectWallet();
    };

    const disconnectWallet = () => {
        walletServiceRef.current?.disconnectWallet();
        setUserRole(USER_ROLES.USER);
    };

    const handleNetworkSwitch = (shouldUseMainnet: boolean) => {
        setIsMainnet(shouldUseMainnet);
        
        // Update contract service
        if (contractServiceRef.current) {
            if (shouldUseMainnet) {
                contractServiceRef.current.switchToMainnet();
            } else {
                contractServiceRef.current.switchToTestnet();
            }
        }

        // Update wallet service network
        if (walletServiceRef.current) {
            walletServiceRef.current.updateNetwork(shouldUseMainnet);
        }

        toast({
            title: "Network Switched",
            description: `Switched to ${shouldUseMainnet ? 'Celo Mainnet' : 'Celo Sepolia'}`
        });
    };

    const renderCurrentView = () => {
        const baseProps = {
            isMainnet,
            walletConnected: !!walletState.account,
            userAddress: walletState.account
        };

        switch (currentView) {
            case 'launchpad':
                return <LaunchpadView {...baseProps} />;
            case 'trading':
                return <TradingView {...baseProps} />;
            case 'profile':
                return <ProfileView {...baseProps} />;
           case 'docs':
               return <DocsView {...baseProps} />;
            case 'admin':
                return (
                    <div className="container mx-auto px-6 py-8 text-center">
                        <h1 className="text-4xl font-bold bg-gradient-accent bg-clip-text text-transparent mb-4">
                            Admin Dashboard
                        </h1>
                        <p className="text-muted-foreground text-lg">
                            Manage your launched tokens and creator settings
                        </p>
                        <div className="mt-8 p-8 border rounded-lg glass-card">
                            <p>Admin dashboard coming soon...</p>
                            <p className="text-sm text-muted-foreground mt-2">
                                Features: Token management, fee adjustments, trading controls
                            </p>
                        </div>
                    </div>
                );
            case 'super-admin':
                return (
                    <div className="container mx-auto px-6 py-8 text-center">
                        <h1 className="text-4xl font-bold bg-gradient-accent bg-clip-text text-transparent mb-4">
                            Super Admin Panel
                        </h1>
                        <p className="text-muted-foreground text-lg">
                            Platform-wide management and configuration
                        </p>
                        <div className="mt-8 p-8 border rounded-lg glass-card">
                            <p>Super admin panel coming soon...</p>
                            <p className="text-sm text-muted-foreground mt-2">
                                Features: Factory settings, treasury management, global controls
                            </p>
                        </div>
                    </div>
                );
            default:
                return <LaunchpadView {...baseProps} />;
        }
    };

    return (
        <div className="min-h-screen grid-bg">
            <Header 
                currentView={currentView}
                onViewChange={setCurrentView}
                userRole={userRole}
                walletState={walletState}
                onConnect={connectWallet}
                onDisconnect={disconnectWallet}
                isMainnet={isMainnet}
                onNetworkSwitch={handleNetworkSwitch}
            />
            
            <main>
                {renderCurrentView()}
            </main>
        </div>
    );
};

const App = () => {
    return (
        <>
            <Routes>
                <Route path="/" element={<Home />} />
            </Routes>
            <Toaster />
        </>
    );
};

export default App;
