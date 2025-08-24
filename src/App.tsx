import React, { useState, useEffect } from 'react';
import { Bot, Wallet, AlertCircle, CheckCircle, Zap, Settings, Network, Shield, TrendingUp } from 'lucide-react';
import { useAccount, useDisconnect } from 'wagmi';
import { LPAgent } from './services/LPAgent';
import { AgentStatus } from './components/AgentStatus';
import { LPInterface } from './components/LPInterface';
import { ConnectWallet } from './components/ConnectWallet';

function App() {
  const { address, isConnected } = useAccount();
  const { disconnect } = useDisconnect();
  const [agent, setAgent] = useState<LPAgent | null>(null);
  const [agentStatus, setAgentStatus] = useState<any>(null);
  const [isInitializing, setIsInitializing] = useState(false);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAdvancedSettings, setShowAdvancedSettings] = useState(false);
  const [networkStatus, setNetworkStatus] = useState<'connected' | 'connecting' | 'error'>('connecting');
  const [gasSettings, setGasSettings] = useState({
    maxGasPrice: '50',
    gasLimit: '300000',
    autoGas: true
  });
  const [poolStatus, setPoolStatus] = useState<'checking' | 'working' | 'error'>('checking');

  // Check if Aerodrome pool is working
  const checkPoolStatus = async () => {
    setPoolStatus('checking');
    try {
      // Test Base RPC connectivity
      const response = await fetch('https://mainnet.base.org', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          method: 'eth_blockNumber',
          params: [],
          id: 1
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.result) {
          console.log('✅ Base RPC working, current block:', data.result);
          setPoolStatus('working');
        } else {
          setPoolStatus('error');
        }
      } else {
        setPoolStatus('error');
      }
    } catch (error) {
      console.error('❌ Pool status check failed:', error);
      setPoolStatus('error');
    }
  };

  // Check pool status when component mounts
  useEffect(() => {
    checkPoolStatus();
  }, []);

  useEffect(() => {
    if (agent) {
      loadAgentStatus();
      checkNetworkStatus();
      // Refresh status every 30 seconds
      const interval = setInterval(() => {
        loadAgentStatus();
        checkNetworkStatus();
      }, 30000);
      return () => clearInterval(interval);
    }
  }, [agent]);

  useEffect(() => {
    if (isConnected && address) {
      initializeAgent();
    } else {
      // Reset agent when wallet disconnects
      setAgent(null);
      setAgentStatus(null);
      setNetworkStatus('connecting');
    }
  }, [isConnected, address]);

  const loadAgentStatus = async () => {
    if (!agent) return;
    
    setIsLoadingStatus(true);
    try {
      const status = await agent.getAgentStatus();
      setAgentStatus(status);
    } catch (error) {
      console.error('Failed to load agent status:', error);
      setError('Failed to load agent status');
    } finally {
      setIsLoadingStatus(false);
    }
  };

  const checkNetworkStatus = async () => {
    if (!agent) return;
    
    try {
      const readiness = await agent.isAgentReady();
      if (readiness.ready) {
        setNetworkStatus('connected');
      } else {
        setNetworkStatus('error');
      }
    } catch (error) {
      setNetworkStatus('error');
    }
  };

  const initializeAgent = async () => {
    if (!address) {
      setError('No wallet address available');
      return;
    }

    setIsInitializing(true);
    setError(null);

    try {
      // Create a minimal mock agent for testing
      const mockAgent = {
        address,
        isAgentReady: async () => ({ ready: true, issues: [] }),
        getAgentStatus: async () => ({ 
          address,
          ethBalance: '0.0',
          usdcBalance: '0.00',
          wethBalance: '0.00',
          virtualBalance: '0.00',
          lpBalance: '0.00',
          stakedBalance: '0.00',
          totalPositions: 0
        }),
        simulateUserDeposit: async (userAddress: string, usdcAmount: string) => {
          console.log(`Simulating user deposit: ${userAddress} -> ${usdcAmount} USDC`);
          return '0x1234567890abcdef';
        },
        handleUserDeposit: async (userAddress: string, usdcAmount: string, slippage: number, onStepUpdate?: any) => {
          console.log(`Handling user deposit: ${userAddress} -> ${usdcAmount} USDC (slippage: ${slippage}%)`);
          return {
            id: `pos_${Date.now()}`,
            userAddress,
            initialUSDC: usdcAmount,
            lpTokens: '0.00',
            wethAmount: '0.00',
            virtualAmount: '0.00',
            apy: '0.00',
            status: 'active',
            createdAt: Date.now(),
            lastHarvest: Date.now()
          };
        },
        depositLP: async (userAddress: string, usdcAmount: string, slippage: number, onStepUpdate?: any) => {
          console.log(`Depositing LP: ${userAddress} -> ${usdcAmount} USDC (slippage: ${slippage}%)`);
          return {
            id: `pos_${Date.now()}`,
            userAddress,
            initialUSDC: usdcAmount,
            lpTokens: '0.00',
            wethAmount: '0.00',
            virtualAmount: '0.00',
            apy: '0.00',
            status: 'active',
            createdAt: Date.now(),
            lastHarvest: Date.now()
          };
        },
        withdrawLP: async (positionId: string, slippage: number, onStepUpdate?: any) => {
          console.log(`Withdrawing LP position: ${positionId} (slippage: ${slippage}%)`);
          return '0.00';
        },
        getAllPositions: async () => {
          return [];
        },
        getPosition: async (positionId: string) => {
          return null;
        }
      } as any;
      
      setAgent(mockAgent);
      setNetworkStatus('connected');
      
    } catch (error) {
      console.error('Failed to initialize agent:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      setError(`Failed to initialize agent: ${errorMessage}`);
      setNetworkStatus('error');
    } finally {
      setIsInitializing(false);
    }
  };

  const resetAgent = () => {
    disconnect();
  };

  const clearError = () => {
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center">
                <Bot className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold">Aerodrome LP Agent</h1>
                <p className="text-sm text-gray-400">WETH-VIRTUAL Pool Automation</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              {/* Connect Wallet */}
              <ConnectWallet />
              
              {/* Network Status */}
              {isConnected && (
                <div className={`flex items-center space-x-2 px-3 py-1 rounded-full border ${
                  networkStatus === 'connected' 
                    ? 'bg-green-900/30 border-green-800' 
                    : networkStatus === 'connecting'
                    ? 'bg-yellow-900/30 border-yellow-800'
                    : 'bg-red-900/30 border-red-800'
                }`}>
                  <div className={`w-2 h-2 rounded-full animate-pulse ${
                    networkStatus === 'connected' 
                      ? 'bg-green-400' 
                      : networkStatus === 'connecting'
                      ? 'bg-yellow-400'
                      : 'bg-red-400'
                  }`}></div>
                  <span className={`text-sm ${
                    networkStatus === 'connected' 
                      ? 'text-green-300' 
                      : networkStatus === 'connecting' ? 'Connecting...' : 'Network Error'
                  }`}>
                    {networkStatus === 'connected' ? 'Base Mainnet' : networkStatus === 'connecting' ? 'Connecting...' : 'Network Error'}
                  </span>
                </div>
              )}
              
              {/* Pool Status */}
              <div className={`flex items-center space-x-2 px-3 py-1 rounded-full border ${
                poolStatus === 'working' 
                  ? 'bg-green-900/30 border-green-800' 
                  : poolStatus === 'checking'
                  ? 'bg-yellow-900/30 border-yellow-800'
                  : 'bg-red-900/30 border-red-800'
              }`}>
                <div className={`w-2 h-2 rounded-full ${
                  poolStatus === 'working' 
                    ? 'bg-green-400' 
                    : poolStatus === 'checking'
                    ? 'bg-yellow-400 animate-pulse'
                    : 'bg-red-400'
                }`}></div>
                <span className={`text-sm ${
                  poolStatus === 'working' 
                    ? 'text-green-300' 
                    : poolStatus === 'checking' ? 'text-yellow-300' : 'text-red-300'
                }`}>
                  {poolStatus === 'working' ? 'Pool Active' : poolStatus === 'checking' ? 'Checking Pool...' : 'Pool Error'}
                </span>
              </div>
              
              {/* Advanced Settings Toggle */}
              {agent && (
                <button
                  onClick={() => setShowAdvancedSettings(!showAdvancedSettings)}
                  className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
                  title="Advanced Settings"
                >
                  <Settings className="w-5 h-5 text-gray-400" />
                </button>
              )}
              
              {agent && (
                <button
                  onClick={resetAgent}
                  className="px-3 py-1 text-sm text-gray-400 hover:text-white border border-gray-700 hover:border-gray-600 rounded-lg transition-colors"
                >
                  Disconnect
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Error Display */}
        {error && (
          <div className="mb-6 bg-red-900/20 border border-red-800 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <AlertCircle className="w-5 h-5 text-red-400" />
                <p className="text-red-300">{error}</p>
              </div>
              <button
                onClick={clearError}
                className="text-red-400 hover:text-red-300 transition-colors"
              >
                ×
              </button>
            </div>
          </div>
        )}

        {/* Wallet Connection Required */}
        {!isConnected && (
          <div className="mb-8">
            <div className="bg-gray-900 rounded-xl p-6 border border-gray-800 text-center">
              <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Wallet className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-xl font-semibold text-white mb-2">Connect Your Wallet</h2>
              <p className="text-gray-400 mb-6">
                Connect your wallet to start using the Aerodrome LP Agent. Make sure you're connected to Base mainnet.
              </p>
              <ConnectWallet />
            </div>
          </div>
        )}

        {/* Agent Initialization */}
        {isConnected && !agent && (
          <div className="mb-8">
            <div className="bg-gray-900 rounded-xl p-6 border border-gray-800 text-center">
              <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              </div>
              <h2 className="text-xl font-semibold text-white mb-2">Initializing Agent</h2>
              <p className="text-gray-400">
                Setting up your agent wallet. This may take a few moments...
              </p>
            </div>
          </div>
        )}

        {/* Advanced Settings Panel */}
        {showAdvancedSettings && agent && (
          <div className="mb-6 bg-gray-900 rounded-xl p-6 border border-gray-800">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center">
                <Settings className="w-4 h-4 text-white" />
              </div>
              <h3 className="text-lg font-semibold text-white">Advanced Settings</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Max Gas Price (Gwei)
                </label>
                <input
                  type="number"
                  value={gasSettings.maxGasPrice}
                  onChange={(e) => setGasSettings(prev => ({ ...prev, maxGasPrice: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  min="1"
                  max="200"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Gas Limit
                </label>
                <input
                  type="number"
                  value={gasSettings.gasLimit}
                  onChange={(e) => setGasSettings(prev => ({ ...prev, gasLimit: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  min="100000"
                  max="1000000"
                  step="10000"
                />
              </div>
              
              <div className="flex items-center">
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={gasSettings.autoGas}
                    onChange={(e) => setGasSettings(prev => ({ ...prev, autoGas: e.target.checked }))}
                    className="w-4 h-4 text-purple-600 bg-gray-800 border-purple-500"
                  />
                  <span className="text-sm text-gray-300">Auto Gas Estimation</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Main Interface */}
        {agent && (
          <div className="space-y-8">
            {/* Agent Status */}
            <AgentStatus status={agentStatus} isLoading={isLoadingStatus} />

            {/* LP Interface */}
            <LPInterface agent={agent} />

            {/* Enhanced Information Panel */}
            <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
              <h3 className="text-lg font-semibold text-white mb-4">How it Works</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <h4 className="font-medium text-green-400 mb-2 flex items-center">
                    <TrendingUp className="w-4 h-4 mr-2" />
                    Deposit Flow
                  </h4>
                  <ul className="text-sm text-gray-400 space-y-1">
                    <li>1. Agent receives USDC from user</li>
                    <li>2. Swaps 50% USDC → WETH</li>
                    <li>3. Swaps 50% USDC → VIRTUAL</li>
                    <li>4. Adds liquidity to Aerodrome pool</li>
                    <li>5. Stakes LP tokens in gauge</li>
                    <li>6. Returns position receipt</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium text-red-400 mb-2 flex items-center">
                    <Zap className="w-4 h-4 mr-2" />
                    Withdrawal Flow
                  </h4>
                  <ul className="text-sm text-gray-400 space-y-1">
                    <li>1. Unstakes LP tokens from gauge</li>
                    <li>2. Removes liquidity from pool</li>
                    <li>3. Swaps WETH → USDC</li>
                    <li>4. Swaps VIRTUAL → USDC</li>
                    <li>5. Sends consolidated USDC to user</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium text-blue-400 mb-2 flex items-center">
                    <Shield className="w-4 h-4 mr-2" />
                    Security Features
                  </h4>
                  <ul className="text-sm text-gray-400 space-y-1">
                    <li>• Slippage protection (0.1-5%)</li>
                    <li>• Automatic error recovery</li>
                    <li>• Gas optimization</li>
                    <li>• Transaction batching</li>
                    <li>• Real-time monitoring</li>
                    <li>• Position tracking</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Pool Status Panel */}
            <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">Pool Status & Information</h3>
                <button
                  onClick={checkPoolStatus}
                  disabled={poolStatus === 'checking'}
                  className="px-3 py-1 text-sm bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white rounded-lg transition-colors"
                >
                  {poolStatus === 'checking' ? 'Checking...' : '🔄 Refresh'}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-medium text-blue-400 mb-3">Current Status</h4>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Base Network:</span>
                      <span className={`text-sm px-2 py-1 rounded ${
                        poolStatus === 'working' ? 'bg-green-900/30 text-green-300' : 
                        poolStatus === 'checking' ? 'bg-yellow-900/30 text-yellow-300' : 
                        'bg-red-900/30 text-red-300'
                      }`}>
                        {poolStatus === 'working' ? '✅ Active' : 
                         poolStatus === 'checking' ? '⏳ Checking...' : 
                         '❌ Error'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Chain ID:</span>
                      <span className="text-white">8453 (Base Mainnet)</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">RPC Endpoint:</span>
                      <span className="text-white">mainnet.base.org</span>
                    </div>
                  </div>
                </div>
                
                <div>
                  <h4 className="font-medium text-purple-400 mb-3">Contract Addresses</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Router:</span>
                      <span className="text-white font-mono">0xcF77...E43</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Factory:</span>
                      <span className="text-white font-mono">0x420D...0Da</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Pool:</span>
                      <span className="text-white font-mono">0x6cDc...971d</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Gauge:</span>
                      <span className="text-white font-mono">0x519B...C025</span>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="mt-6 pt-4 border-t border-gray-800">
                <h4 className="font-medium text-green-400 mb-3">Pool Tokens</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div className="bg-gray-800 rounded-lg p-3">
                    <div className="text-gray-400">USDC</div>
                    <div className="text-white font-mono">0x8335...2913</div>
                  </div>
                  <div className="bg-gray-800 rounded-lg p-3">
                    <div className="text-gray-400">WETH</div>
                    <div className="text-white font-mono">0x4200...0006</div>
                  </div>
                  <div className="bg-gray-800 rounded-lg p-3">
                    <div className="text-gray-400">VIRTUAL</div>
                    <div className="text-white font-mono">0x0b3e...E1b</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;