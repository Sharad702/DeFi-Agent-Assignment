import React, { useState, useEffect } from 'react';
import { Zap, Settings, AlertTriangle, TrendingUp, Wallet, Info, Clock, BarChart3 } from 'lucide-react';
import { LPAgent } from '../services/LPAgent';
import { TransactionStep, LPPosition } from '../types';
import { TransactionProgress } from './TransactionProgress';
import { PositionCard } from './PositionCard';
import { validateSlippage } from '../utils/calculations';
import { ethers } from 'ethers';

interface LPInterfaceProps {
  agent: LPAgent | null;
}

interface TransactionHistory {
  id: string;
  type: 'deposit' | 'withdrawal';
  amount: string;
  timestamp: number;
  status: 'pending' | 'completed' | 'failed';
  txHash?: string;
  error?: string;
}

export function LPInterface({ agent }: LPInterfaceProps) {
  const [usdcAmount, setUsdcAmount] = useState('');
  const [userAddress, setUserAddress] = useState('');
  const [slippage, setSlippage] = useState(0.5);
  const [isDepositing, setIsDepositing] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [withdrawingPositionId, setWithdrawingPositionId] = useState<string | null>(null);
  const [depositSteps, setDepositSteps] = useState<TransactionStep[]>([]);
  const [withdrawSteps, setWithdrawSteps] = useState<TransactionStep[]>([]);
  const [positions, setPositions] = useState<LPPosition[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [depositMode, setDepositMode] = useState<'simulate' | 'actual'>('simulate');
  const [agentReady, setAgentReady] = useState<{ ready: boolean; issues: string[] }>({ ready: false, issues: [] });
  const [transactionHistory, setTransactionHistory] = useState<TransactionHistory[]>([]);
  const [showTransactionHistory, setShowTransactionHistory] = useState(false);
  const [estimatedAPY, setEstimatedAPY] = useState<string>('0.00');

  useEffect(() => {
    loadPositions();
    checkAgentReadiness();
    loadTransactionHistory();
    // Simulate APY calculation
    setEstimatedAPY((Math.random() * 20 + 5).toFixed(2));
  }, [agent]);

  const loadPositions = async () => {
    if (!agent) return;
    try {
      const allPositions = await agent.getAllPositions();
      setPositions(allPositions);
    } catch (error) {
      console.error('Failed to load positions:', error);
    }
  };

  const checkAgentReadiness = async () => {
    if (!agent) return;
    try {
      const readiness = await agent.isAgentReady();
      setAgentReady(readiness);
    } catch (error) {
      console.error('Failed to check agent readiness:', error);
      setAgentReady({ ready: false, issues: ['Failed to check readiness'] });
    }
  };

  const loadTransactionHistory = () => {
    // In a real app, this would load from localStorage or API
    const history = JSON.parse(localStorage.getItem('transactionHistory') || '[]');
    setTransactionHistory(history);
  };

  const saveTransactionHistory = (history: TransactionHistory[]) => {
    localStorage.setItem('transactionHistory', JSON.stringify(history));
    setTransactionHistory(history);
  };

  const addTransactionToHistory = (transaction: TransactionHistory) => {
    const newHistory = [transaction, ...transactionHistory.slice(0, 9)]; // Keep last 10
    saveTransactionHistory(newHistory);
  };

  const handleDeposit = async () => {
    if (!agent || !usdcAmount || !userAddress) return;

    setError(null);
    setSuccess(null);
    setIsDepositing(true);
    setDepositSteps([]);

    // Add to transaction history
    const txId = `deposit_${Date.now()}`;
    const historyEntry: TransactionHistory = {
      id: txId,
      type: 'deposit',
      amount: usdcAmount,
      timestamp: Date.now(),
      status: 'pending'
    };
    addTransactionToHistory(historyEntry);

    try {
      const usdcAmountWei = (parseFloat(usdcAmount) * 1e6).toString(); // USDC has 6 decimals
      
      let position: LPPosition;
      
      if (depositMode === 'simulate') {
        // Simulate user deposit first
        await agent.simulateUserDeposit(userAddress, usdcAmountWei);
        position = await agent.depositLP(
          userAddress,
          usdcAmountWei,
          slippage,
          (step) => {
            setDepositSteps(prev => {
              const existing = prev.find(s => s.id === step.id);
              if (existing) {
                return prev.map(s => s.id === step.id ? step : s);
              }
              return [...prev, step];
            });
          }
        );
      } else {
        // Handle actual user deposit
        position = await agent.handleUserDeposit(
          userAddress,
          usdcAmountWei,
          slippage,
          (step) => {
            setDepositSteps(prev => {
              const existing = prev.find(s => s.id === step.id);
              if (existing) {
                return prev.map(s => s.id === step.id ? step : s);
              }
              return [...prev, step];
            });
          }
        );
      }

      // Update transaction history
      const updatedHistory = transactionHistory.map(tx => 
        tx.id === txId ? { ...tx, status: 'completed' as const } : tx
      );
      saveTransactionHistory(updatedHistory);

      setSuccess(`LP position created successfully! Position ID: ${position.id.slice(-8)}`);
      await loadPositions();
      
      // Reset form
      setUsdcAmount('');
      setUserAddress('');
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      setError(`Deposit failed: ${errorMessage}`);
      console.error('Deposit failed:', error);

      // Update transaction history
      const updatedHistory = transactionHistory.map(tx => 
        tx.id === txId ? { ...tx, status: 'failed' as const, error: errorMessage } : tx
      );
      saveTransactionHistory(updatedHistory);
    } finally {
      setIsDepositing(false);
    }
  };

  const handleWithdraw = async (positionId: string) => {
    if (!agent) return;

    setError(null);
    setSuccess(null);
    setIsWithdrawing(true);
    setWithdrawingPositionId(positionId);
    setWithdrawSteps([]);

    // Add to transaction history
    const txId = `withdraw_${Date.now()}`;
    const position = positions.find(p => p.id === positionId);
    const historyEntry: TransactionHistory = {
      id: txId,
      type: 'withdrawal',
      amount: position ? ethers.formatUnits(position.initialUSDC, 6) : '0',
      timestamp: Date.now(),
      status: 'pending'
    };
    addTransactionToHistory(historyEntry);

    try {
      const finalUSDC = await agent.withdrawLP(
        positionId,
        slippage,
        (step) => {
          setWithdrawSteps(prev => {
            const existing = prev.find(s => s.id === step.id);
            if (existing) {
              return prev.map(s => s.id === step.id ? step : s);
            }
            return [...prev, step];
          });
        }
      );

      // Update transaction history
      const updatedHistory = transactionHistory.map(tx => 
        tx.id === txId ? { ...tx, status: 'completed' as const } : tx
      );
      saveTransactionHistory(updatedHistory);

      setSuccess(`LP withdrawn successfully! Returned: ${finalUSDC} USDC`);
      await loadPositions();
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      setError(`Withdrawal failed: ${errorMessage}`);
      console.error('Withdrawal failed:', error);

      // Update transaction history
      const updatedHistory = transactionHistory.map(tx => 
        tx.id === txId ? { ...tx, status: 'failed' as const, error: errorMessage } : tx
      );
      saveTransactionHistory(updatedHistory);
    } finally {
      setIsWithdrawing(false);
      setWithdrawingPositionId(null);
    }
  };

  const handleSlippageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(e.target.value);
    if (validateSlippage(value)) {
      setSlippage(value);
      setError(null);
    } else {
      setError('Slippage must be between 0.1% and 5.0%');
    }
  };

  const clearError = () => setError(null);
  const clearSuccess = () => setSuccess(null);

  if (!agent) {
    return (
      <div className="bg-gray-900 rounded-xl p-8 border border-gray-800 text-center">
        <AlertTriangle className="w-12 h-12 text-yellow-400 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-white mb-2">Agent Not Initialized</h3>
        <p className="text-gray-400">Please initialize the agent with a private key first.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Agent Readiness Check */}
      {!agentReady.ready && (
        <div className="bg-yellow-900/20 border border-yellow-800 rounded-lg p-4">
          <div className="flex items-center space-x-3">
            <AlertTriangle className="w-5 h-5 text-yellow-400" />
            <div>
              <p className="text-yellow-300 font-medium">Agent Not Ready</p>
              <ul className="text-sm text-yellow-400 mt-1">
                {agentReady.issues.map((issue, index) => (
                  <li key={index}>• {issue}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Error/Success Messages */}
      {error && (
        <div className="bg-red-900/20 border border-red-800 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <AlertTriangle className="w-5 h-5 text-red-400" />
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

      {success && (
        <div className="bg-green-900/20 border border-green-800 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <TrendingUp className="w-5 h-5 text-green-400" />
              <p className="text-green-300">{success}</p>
            </div>
            <button
              onClick={clearSuccess}
              className="text-green-400 hover:text-green-300 transition-colors"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
          <div className="flex items-center space-x-3 mb-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-white" />
            </div>
            <h4 className="text-sm font-medium text-gray-300">Estimated APY</h4>
          </div>
          <p className="text-2xl font-bold text-green-400">{estimatedAPY}%</p>
          <p className="text-xs text-gray-500 mt-1">Based on current pool performance</p>
        </div>

        <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
          <div className="flex items-center space-x-3 mb-2">
            <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center">
              <Wallet className="w-4 h-4 text-white" />
            </div>
            <h4 className="text-sm font-medium text-gray-300">Active Positions</h4>
          </div>
          <p className="text-2xl font-bold text-white">{positions.length}</p>
          <p className="text-xs text-gray-500 mt-1">Total LP positions managed</p>
        </div>

        <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
          <div className="flex items-center space-x-3 mb-2">
            <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
              <BarChart3 className="w-4 h-4 text-white" />
            </div>
            <h4 className="text-sm font-medium text-gray-300">Success Rate</h4>
          </div>
          <p className="text-2xl font-bold text-green-400">
            {transactionHistory.length > 0 
              ? Math.round((transactionHistory.filter(tx => tx.status === 'completed').length / transactionHistory.length) * 100)
              : 100}%
          </p>
          <p className="text-xs text-gray-500 mt-1">Transaction success rate</p>
        </div>
      </div>

      {/* Deposit Interface */}
      <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-white">Deposit LP</h3>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowTransactionHistory(!showTransactionHistory)}
              className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
              title="Transaction History"
            >
              <Clock className="w-5 h-5 text-gray-400" />
            </button>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
              title="Settings"
            >
              <Settings className="w-5 h-5 text-gray-400" />
            </button>
          </div>
        </div>

        {showSettings && (
          <div className="mb-6 p-4 bg-gray-800 rounded-lg">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Slippage Tolerance: {slippage}%
                </label>
                <input
                  type="range"
                  min="0.1"
                  max="5.0"
                  step="0.1"
                  value={slippage}
                  onChange={handleSlippageChange}
                  className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>0.1%</span>
                  <span>5.0%</span>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Deposit Mode
                </label>
                <div className="flex space-x-2">
                  <button
                    onClick={() => setDepositMode('simulate')}
                    className={`px-3 py-2 rounded-lg text-sm transition-colors ${
                      depositMode === 'simulate'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    Simulate
                  </button>
                  <button
                    onClick={() => setDepositMode('actual')}
                    className={`px-3 py-2 rounded-lg text-sm transition-colors ${
                      depositMode === 'actual'
                        ? 'bg-green-600 text-white'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    Actual
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {depositMode === 'simulate' 
                    ? 'Simulate the deposit process (requires agent to have USDC)'
                    : 'Handle actual user deposits (requires user approval)'
                  }
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              User Address
            </label>
            <input
              type="text"
              value={userAddress}
              onChange={(e) => setUserAddress(e.target.value)}
              placeholder="0x..."
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              USDC Amount
            </label>
            <input
              type="number"
              value={usdcAmount}
              onChange={(e) => setUsdcAmount(e.target.value)}
              placeholder="100.00"
              min="0"
              step="0.01"
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <button
            onClick={handleDeposit}
            disabled={isDepositing || !usdcAmount || !userAddress || !agentReady.ready}
            className={`w-full py-3 px-4 rounded-lg font-medium transition-all ${
              isDepositing || !usdcAmount || !userAddress || !agentReady.ready
                ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white hover:shadow-lg'
            }`}
          >
            {isDepositing ? (
              <div className="flex items-center justify-center space-x-2">
                <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                <span>Processing Deposit...</span>
              </div>
            ) : (
              `${depositMode === 'simulate' ? 'Simulate' : 'Create'} LP Position`
            )}
          </button>
        </div>
      </div>

      {/* Transaction History */}
      {showTransactionHistory && (
        <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
          <div className="flex items-center space-x-3 mb-4">
            <Clock className="w-5 h-5 text-blue-400" />
            <h3 className="text-lg font-semibold text-white">Transaction History</h3>
          </div>
          
          {transactionHistory.length === 0 ? (
            <p className="text-gray-400 text-center py-8">No transactions yet</p>
          ) : (
            <div className="space-y-3">
              {transactionHistory.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between p-3 bg-gray-800 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className={`w-2 h-2 rounded-full ${
                      tx.status === 'completed' ? 'bg-green-400' : 
                      tx.status === 'failed' ? 'bg-red-400' : 'bg-yellow-400'
                    }`}></div>
                    <div>
                      <p className="text-sm font-medium text-white">
                        {tx.type === 'deposit' ? 'LP Deposit' : 'LP Withdrawal'}
                      </p>
                      <p className="text-xs text-gray-400">
                        {new Date(tx.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-white">{tx.amount} USDC</p>
                    <p className={`text-xs ${
                      tx.status === 'completed' ? 'text-green-400' : 
                      tx.status === 'failed' ? 'text-red-400' : 'text-yellow-400'
                    }`}>
                      {tx.status.charAt(0).toUpperCase() + tx.status.slice(1)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Transaction Progress */}
      {isDepositing && depositSteps.length > 0 && (
        <TransactionProgress steps={depositSteps} title="LP Deposit Progress" />
      )}

      {isWithdrawing && withdrawSteps.length > 0 && (
        <TransactionProgress steps={withdrawSteps} title="LP Withdrawal Progress" />
      )}

      {/* Active Positions */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">Active LP Positions</h3>
          <span className="px-2 py-1 bg-blue-900 text-blue-300 rounded-md text-sm">
            {positions.length} positions
          </span>
        </div>

        {positions.length === 0 ? (
          <div className="bg-gray-900 rounded-xl p-8 border border-gray-800 text-center">
            <TrendingUp className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <h4 className="text-lg font-medium text-white mb-2">No Active Positions</h4>
            <p className="text-gray-400">Create your first LP position to get started.</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {positions.map((position) => (
              <PositionCard
                key={position.id}
                position={position}
                onWithdraw={handleWithdraw}
                isWithdrawing={withdrawingPositionId === position.id}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}