import React, { useState, useEffect } from 'react';
import { CheckCircle, Clock, AlertCircle, ExternalLink, Timer, Fuel, Info } from 'lucide-react';
import { TransactionStep } from '../types';

interface TransactionProgressProps {
  steps: TransactionStep[];
  title: string;
}

export function TransactionProgress({ steps, title }: TransactionProgressProps) {
  const [startTime] = useState(Date.now());
  const [elapsedTime, setElapsedTime] = useState(0);
  const [estimatedTotalTime, setEstimatedTotalTime] = useState(0);

  useEffect(() => {
    // Estimate total time based on number of steps (rough estimate)
    const estimatedTimePerStep = 30000; // 30 seconds per step
    setEstimatedTotalTime(steps.length * estimatedTimePerStep);

    const interval = setInterval(() => {
      setElapsedTime(Date.now() - startTime);
    }, 1000);

    return () => clearInterval(interval);
  }, [steps.length, startTime]);

  const getStepIcon = (status: TransactionStep['status']) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-400" />;
      case 'executing':
        return <Clock className="w-5 h-5 text-blue-400 animate-spin" />;
      case 'failed':
        return <AlertCircle className="w-5 h-5 text-red-400" />;
      default:
        return <div className="w-5 h-5 border-2 border-gray-600 rounded-full" />;
    }
  };

  const getStepColor = (status: TransactionStep['status']) => {
    switch (status) {
      case 'completed':
        return 'text-green-400';
      case 'executing':
        return 'text-blue-400';
      case 'failed':
        return 'text-red-400';
      default:
        return 'text-gray-500';
    }
  };

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    
    if (minutes > 0) {
      return `${minutes}m ${remainingSeconds}s`;
    }
    return `${seconds}s`;
  };

  const completedSteps = steps.filter(s => s.status === 'completed').length;
  const failedSteps = steps.filter(s => s.status === 'failed').length;
  const progressPercentage = (completedSteps / steps.length) * 100;
  const isCompleted = completedSteps === steps.length;
  const hasFailures = failedSteps > 0;

  const getProgressBarColor = () => {
    if (hasFailures) return 'bg-red-500';
    if (isCompleted) return 'bg-green-500';
    return 'bg-gradient-to-r from-blue-500 to-purple-500';
  };

  const getStatusText = () => {
    if (hasFailures) return 'Transaction failed';
    if (isCompleted) return 'Transaction completed successfully';
    return 'Transaction in progress';
  };

  const getStatusColor = () => {
    if (hasFailures) return 'text-red-400';
    if (isCompleted) return 'text-green-400';
    return 'text-blue-400';
  };

  return (
    <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-semibold text-white">{title}</h3>
          <div className={`px-3 py-1 rounded-full text-xs font-medium ${
            hasFailures 
              ? 'bg-red-900/30 text-red-300 border border-red-800'
              : isCompleted
              ? 'bg-green-900/30 text-green-300 border border-green-800'
              : 'bg-blue-900/30 text-blue-300 border border-blue-800'
          }`}>
            {getStatusText()}
          </div>
        </div>
        
        <div className="w-full bg-gray-800 rounded-full h-2 mb-2">
          <div 
            className={`${getProgressBarColor()} h-2 rounded-full transition-all duration-500 ease-out`}
            style={{ width: `${progressPercentage}%` }}
          ></div>
        </div>
        
        <div className="flex items-center justify-between text-sm">
          <p className="text-gray-400">
            {completedSteps} of {steps.length} steps completed ({Math.round(progressPercentage)}%)
          </p>
          <div className="flex items-center space-x-4 text-xs text-gray-500">
            <div className="flex items-center space-x-1">
              <Timer className="w-3 h-3" />
              <span>Elapsed: {formatTime(elapsedTime)}</span>
            </div>
            {!isCompleted && !hasFailures && (
              <div className="flex items-center space-x-1">
                <Clock className="w-3 h-3" />
                <span>Est. remaining: {formatTime(Math.max(0, estimatedTotalTime - elapsedTime))}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Transaction Summary */}
      <div className="mb-6 p-4 bg-gray-800 rounded-lg">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-400 rounded-full"></div>
            <span className="text-gray-400">Completed:</span>
            <span className="text-white font-medium">{completedSteps}</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
            <span className="text-gray-400">In Progress:</span>
            <span className="text-white font-medium">{steps.filter(s => s.status === 'executing').length}</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
            <span className="text-gray-400">Pending:</span>
            <span className="text-white font-medium">{steps.filter(s => s.status === 'pending').length}</span>
          </div>
        </div>
        {hasFailures && (
          <div className="mt-3 p-3 bg-red-900/20 border border-red-800 rounded-lg">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-red-400" />
              <span className="text-red-300 text-sm">
                {failedSteps} step{failedSteps > 1 ? 's' : ''} failed. Check details below.
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-4">
        {steps.map((step, index) => (
          <div key={step.id} className={`flex items-start space-x-4 p-3 rounded-lg transition-colors ${
            step.status === 'executing' ? 'bg-blue-900/20 border border-blue-800' :
            step.status === 'failed' ? 'bg-red-900/20 border border-red-800' :
            step.status === 'completed' ? 'bg-green-900/20 border border-green-800' :
            'bg-gray-800'
          }`}>
            <div className="flex-shrink-0 mt-0.5">
              {getStepIcon(step.status)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <p className={`text-sm font-medium ${getStepColor(step.status)}`}>
                    {step.name}
                  </p>
                  {step.status === 'executing' && (
                    <div className="flex space-x-1">
                      <div className="w-1 h-1 bg-blue-400 rounded-full animate-bounce"></div>
                      <div className="w-1 h-1 bg-blue-400 rounded-full animate-bounce delay-100"></div>
                      <div className="w-1 h-1 bg-blue-400 rounded-full animate-bounce delay-200"></div>
                    </div>
                  )}
                </div>
                <span className="text-xs text-gray-500">Step {index + 1}</span>
              </div>
              
              {step.txHash && (
                <div className="mt-2 flex items-center space-x-2">
                  <Fuel className="w-3 h-3 text-gray-400" />
                  <a
                    href={`https://basescan.org/tx/${step.txHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-400 hover:text-blue-300 flex items-center space-x-1 transition-colors"
                  >
                    <span className="font-mono">{step.txHash.slice(0, 10)}...</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
              
              {step.error && (
                <div className="mt-2 p-2 bg-red-900/20 border border-red-800 rounded">
                  <div className="flex items-start space-x-2">
                    <Info className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
                    <p className="text-xs text-red-400">{step.error}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Completion Message */}
      {isCompleted && !hasFailures && (
        <div className="mt-6 p-4 bg-green-900/20 border border-green-800 rounded-lg">
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-5 h-5 text-green-400" />
            <p className="text-green-300 font-medium">
              All steps completed successfully! Your transaction has been processed.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}