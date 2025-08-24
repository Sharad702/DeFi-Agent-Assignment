import React from 'react';
import { Activity, Wallet, TrendingUp, Zap, AlertTriangle, CheckCircle } from 'lucide-react';

interface AgentStatusProps {
  status: {
    address: string;
    ethBalance: string;
    usdcBalance: string;
    wethBalance: string;
    virtualBalance: string;
    lpBalance: string;
    stakedBalance: string;
    totalPositions: number;
  } | null;
  isLoading: boolean;
}

export function AgentStatus({ status, isLoading }: AgentStatusProps) {
  if (isLoading) {
    return (
      <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <Activity className="w-4 h-4 text-white animate-pulse" />
          </div>
          <h3 className="text-lg font-semibold text-white">Agent Status</h3>
        </div>
        <div className="space-y-3">
          <div className="animate-pulse">
            <div className="h-4 bg-gray-800 rounded w-3/4"></div>
          </div>
          <div className="animate-pulse">
            <div className="h-4 bg-gray-800 rounded w-1/2"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!status) {
    return (
      <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-8 h-8 bg-gray-600 rounded-lg flex items-center justify-center">
            <Activity className="w-4 h-4 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-white">Agent Status</h3>
        </div>
        <p className="text-gray-400">Agent not initialized</p>
      </div>
    );
  }

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatBalance = (balance: string, symbol: string, decimals: number = 4) => {
    const num = parseFloat(balance);
    if (num === 0) return `0 ${symbol}`;
    if (num < 0.0001) return `<0.0001 ${symbol}`;
    return `${num.toFixed(decimals)} ${symbol}`;
  };

  // Determine operational status
  const ethBalance = parseFloat(status.ethBalance);
  const isLowOnGas = ethBalance < 0.01;
  const hasPositions = status.totalPositions > 0;
  const operationalStatus = isLowOnGas ? 'warning' : 'ready';

  return (
    <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
      <div className="flex items-center space-x-3 mb-6">
        <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
          <Activity className="w-4 h-4 text-white" />
        </div>
        <h3 className="text-lg font-semibold text-white">Agent Status</h3>
        <div className={`px-2 py-1 rounded-md text-xs font-medium ${
          operationalStatus === 'ready' 
            ? 'bg-green-900 text-green-300' 
            : 'bg-yellow-900 text-yellow-300'
        }`}>
          {operationalStatus === 'ready' ? 'ACTIVE' : 'LOW GAS'}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="flex items-center space-x-3">
            <Wallet className="w-5 h-5 text-blue-400" />
            <div>
              <p className="text-sm text-gray-400">Agent Address</p>
              <p className="text-white font-mono text-sm">{formatAddress(status.address)}</p>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-medium text-gray-300 flex items-center">
              <TrendingUp className="w-4 h-4 mr-2" />
              Token Balances
            </h4>
            <div className="space-y-2 pl-6">
              <div className="flex justify-between">
                <span className="text-gray-400">ETH</span>
                <span className={`font-mono ${
                  isLowOnGas ? 'text-yellow-400' : 'text-white'
                }`}>
                  {formatBalance(status.ethBalance, 'ETH')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">USDC</span>
                <span className="text-white font-mono">{formatBalance(status.usdcBalance, 'USDC', 2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">WETH</span>
                <span className="text-white font-mono">{formatBalance(status.wethBalance, 'WETH')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">VIRTUAL</span>
                <span className="text-white font-mono">{formatBalance(status.virtualBalance, 'VIRTUAL')}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-gray-300 flex items-center">
              <Zap className="w-4 h-4 mr-2" />
              LP Positions
            </h4>
            <div className="space-y-2 pl-6">
              <div className="flex justify-between">
                <span className="text-gray-400">Total Positions</span>
                <span className="text-white font-mono">{status.totalPositions}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">LP Tokens</span>
                <span className="text-white font-mono">{formatBalance(status.lpBalance, 'LP')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-green-400">Staked LP</span>
                <span className="text-green-400 font-mono">{formatBalance(status.stakedBalance, 'LP')}</span>
              </div>
            </div>
          </div>

          <div className={`mt-6 p-4 rounded-lg ${
            operationalStatus === 'ready' ? 'bg-gray-800' : 'bg-yellow-900/20 border border-yellow-800'
          }`}>
            <div className="flex items-center space-x-2 mb-2">
              {operationalStatus === 'ready' ? (
                <CheckCircle className="w-4 h-4 text-green-400" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-yellow-400" />
              )}
              <span className="text-sm text-gray-300">System Status</span>
            </div>
            {operationalStatus === 'ready' ? (
              <p className="text-green-400 text-sm">Ready for operations</p>
            ) : (
              <div className="text-yellow-400 text-sm">
                <p>Low on gas - please fund agent wallet</p>
                <p className="text-xs mt-1">Minimum recommended: 0.01 ETH</p>
              </div>
            )}
          </div>

          {hasPositions && (
            <div className="mt-4 p-4 bg-blue-900/20 border border-blue-800 rounded-lg">
              <div className="flex items-center space-x-2 mb-2">
                <TrendingUp className="w-4 h-4 text-blue-400" />
                <span className="text-sm text-gray-300">Active Positions</span>
              </div>
              <p className="text-blue-400 text-sm">
                Managing {status.totalPositions} LP position{status.totalPositions !== 1 ? 's' : ''}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}