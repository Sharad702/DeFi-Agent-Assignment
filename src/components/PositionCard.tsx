import React, { useState, useEffect } from 'react';
import { TrendingUp, Calendar, DollarSign, Zap, Clock, BarChart3, Info } from 'lucide-react';
import { LPPosition } from '../types';
import { ethers } from 'ethers';

interface PositionCardProps {
  position: LPPosition;
  onWithdraw: (positionId: string) => void;
  isWithdrawing?: boolean;
}

export function PositionCard({ position, onWithdraw, isWithdrawing }: PositionCardProps) {
  const [showDetails, setShowDetails] = useState(false);
  const [estimatedValue, setEstimatedValue] = useState<string>('0.00');
  const [timeElapsed, setTimeElapsed] = useState<string>('');

  useEffect(() => {
    // Simulate estimated value calculation (in real app, this would fetch from API)
    const baseValue = parseFloat(ethers.formatUnits(position.initialUSDC, 6));
    const randomGrowth = 1 + (Math.random() * 0.1 - 0.05); // ±5% variation
    setEstimatedValue((baseValue * randomGrowth).toFixed(2));

    // Calculate time elapsed
    const updateTimeElapsed = () => {
      const elapsed = Date.now() - position.timestamp;
      const days = Math.floor(elapsed / (1000 * 60 * 60 * 24));
      const hours = Math.floor((elapsed % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((elapsed % (1000 * 60 * 60)) / (1000 * 60));
      
      if (days > 0) {
        setTimeElapsed(`${days}d ${hours}h ago`);
      } else if (hours > 0) {
        setTimeElapsed(`${hours}h ${minutes}m ago`);
      } else {
        setTimeElapsed(`${minutes}m ago`);
      }
    };

    updateTimeElapsed();
    const interval = setInterval(updateTimeElapsed, 60000); // Update every minute
    return () => clearInterval(interval);
  }, [position]);

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const handleWithdraw = () => {
    if (!isWithdrawing) {
      onWithdraw(position.id);
    }
  };

  const getValueChangeColor = () => {
    const currentValue = parseFloat(estimatedValue);
    const initialValue = parseFloat(ethers.formatUnits(position.initialUSDC, 6));
    const change = currentValue - initialValue;
    return change >= 0 ? 'text-green-400' : 'text-red-400';
  };

  const getValueChangeIcon = () => {
    const currentValue = parseFloat(estimatedValue);
    const initialValue = parseFloat(ethers.formatUnits(position.initialUSDC, 6));
    const change = currentValue - initialValue;
    return change >= 0 ? '↗' : '↘';
  };

  return (
    <div className="bg-gray-900 rounded-xl p-6 border border-gray-800 hover:border-gray-700 transition-colors">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">WETH-VIRTUAL LP</h3>
            <p className="text-sm text-gray-400">Position #{position.id.slice(-8)}</p>
          </div>
        </div>
        <div className="px-3 py-1 bg-green-900 text-green-300 rounded-full text-xs font-medium">
          ACTIVE
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="space-y-3">
          <div className="flex items-center space-x-2">
            <DollarSign className="w-4 h-4 text-green-400" />
            <div>
              <p className="text-xs text-gray-400">Initial USDC</p>
              <p className="text-white font-mono">{ethers.formatUnits(position.initialUSDC, 6)} USDC</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Zap className="w-4 h-4 text-purple-400" />
            <div>
              <p className="text-xs text-gray-400">Staked LP</p>
              <p className="text-white font-mono">{ethers.formatUnits(position.stakedAmount, 18)} LP</p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center space-x-2">
            <Calendar className="w-4 h-4 text-blue-400" />
            <div>
              <p className="text-xs text-gray-400">Created</p>
              <p className="text-white text-sm">{formatDate(position.timestamp)}</p>
            </div>
          </div>
          <div>
            <p className="text-xs text-gray-400">User</p>
            <p className="text-white font-mono text-sm">{formatAddress(position.user)}</p>
          </div>
        </div>
      </div>

      {/* Estimated Value */}
      <div className="mb-6 p-4 bg-gray-800 rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <BarChart3 className="w-4 h-4 text-blue-400" />
            <span className="text-sm text-gray-300">Estimated Value</span>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold text-white">${estimatedValue}</p>
            <p className={`text-sm ${getValueChangeColor()}`}>
              {getValueChangeIcon()} {timeElapsed}
            </p>
          </div>
        </div>
      </div>

      {/* Detailed Information */}
      {showDetails && (
        <div className="mb-6 p-4 bg-gray-800 rounded-lg space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-400">Position ID</span>
            <span className="text-sm text-white font-mono">{position.id}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-400">User Address</span>
            <span className="text-sm text-white font-mono">{position.user}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-400">LP Tokens</span>
            <span className="text-sm text-white font-mono">{ethers.formatUnits(position.lpTokens, 18)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-400">Staked Amount</span>
            <span className="text-sm text-white font-mono">{ethers.formatUnits(position.stakedAmount, 18)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-400">Created At</span>
            <span className="text-sm text-white">{new Date(position.timestamp).toISOString()}</span>
          </div>
        </div>
      )}

      <div className="flex space-x-3">
        <button
          onClick={handleWithdraw}
          disabled={isWithdrawing}
          className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all ${
            isWithdrawing
              ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
              : 'bg-red-600 hover:bg-red-700 text-white hover:shadow-lg'
          }`}
        >
          {isWithdrawing ? (
            <div className="flex items-center justify-center space-x-2">
              <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
              <span>Withdrawing...</span>
            </div>
          ) : (
            'Withdraw LP'
          )}
        </button>
        <button 
          onClick={() => setShowDetails(!showDetails)}
          className={`px-4 py-2 border rounded-lg transition-colors ${
            showDetails 
              ? 'border-blue-500 text-blue-400 bg-blue-900/20' 
              : 'border-gray-600 text-gray-300 hover:border-gray-500'
          }`}
        >
          {showDetails ? 'Hide' : 'Details'}
        </button>
      </div>
    </div>
  );
}