import { WalletService } from './WalletService';
import { TokenService } from './TokenService';
import { AerodromeService } from './AerodromeService';
import { POOL_TOKENS, AERODROME_ADDRESSES } from '../config/contracts';
import { TransactionStep, LPPosition } from '../types';
import { ethers } from 'ethers';

export class LPAgent {
  private walletService: WalletService;
  private tokenService: TokenService;
  private aerodromeService!: AerodromeService; // Using definite assignment assertion
  private positions: Map<string, LPPosition> = new Map();
  
  constructor(agentPrivateKey: string) {
    this.walletService = new WalletService();
    this.tokenService = new TokenService(this.walletService);
    
    // Initialize wallet first
    this.initializeAgent(agentPrivateKey);
  }
  
  private async initializeAgent(privateKey: string): Promise<void> {
    await this.walletService.initializeAgentWallet(privateKey);
    this.aerodromeService = new AerodromeService(this.walletService, this.tokenService);
  }

  async depositLP(
    userAddress: string, 
    usdcAmount: string, 
    slippage: number = 0.5,
    onStepUpdate?: (step: TransactionStep) => void
  ): Promise<LPPosition> {
    const positionId = `${userAddress}_${Date.now()}`;
    const steps: TransactionStep[] = [
      { id: 'transfer', name: 'Receiving USDC from user', status: 'pending' },
      { id: 'approve1', name: 'Approving USDC for swaps', status: 'pending' },
      { id: 'swap1', name: 'Swapping 50% USDC to WETH', status: 'pending' },
      { id: 'swap2', name: 'Swapping 50% USDC to VIRTUAL', status: 'pending' },
      { id: 'approve2', name: 'Approving tokens for liquidity', status: 'pending' },
      { id: 'addLP', name: 'Adding liquidity to pool', status: 'pending' },
      { id: 'approve3', name: 'Approving LP tokens for staking', status: 'pending' },
      { id: 'stake', name: 'Staking LP tokens in gauge', status: 'pending' }
    ];

    try {
      // Step 1: Receive USDC from user
      await this.updateStep(steps[0], 'executing', onStepUpdate);
      console.log(`Receiving ${ethers.formatUnits(usdcAmount, 6)} USDC from user ${userAddress}`);
      
      // In a real implementation, this would be a transferFrom call
      // For now, we'll simulate it by checking if the agent has sufficient USDC
      const agentUSDCBalance = await this.tokenService.getTokenBalance(POOL_TOKENS.USDC, 6);
      if (BigInt(agentUSDCBalance) < BigInt(usdcAmount)) {
        throw new Error(`Agent has insufficient USDC. Required: ${ethers.formatUnits(usdcAmount, 6)}, Available: ${agentUSDCBalance}`);
      }
      
      await this.updateStep(steps[0], 'completed', onStepUpdate);

      // Step 2: Approve USDC for router
      await this.updateStep(steps[1], 'executing', onStepUpdate);
      const approveTx1 = await this.tokenService.approveToken(
        POOL_TOKENS.USDC,
        AERODROME_ADDRESSES.router,
        usdcAmount
      );
      await this.updateStep(steps[1], 'completed', onStepUpdate, approveTx1);

      // Calculate amounts for 50/50 split
      const halfAmount = (BigInt(usdcAmount) / 2n).toString();

      // Step 3: Swap 50% USDC to WETH
      await this.updateStep(steps[2], 'executing', onStepUpdate);
      const swapTx1 = await this.aerodromeService.swapUSDCToWETH(halfAmount, slippage);
      await this.updateStep(steps[2], 'completed', onStepUpdate, swapTx1);

      // Step 4: Swap 50% USDC to VIRTUAL
      await this.updateStep(steps[3], 'executing', onStepUpdate);
      const swapTx2 = await this.aerodromeService.swapUSDCToVIRTUAL(halfAmount, slippage);
      await this.updateStep(steps[3], 'completed', onStepUpdate, swapTx2);

      // Get actual balances after swaps
      const wethBalance = await this.tokenService.getTokenBalance(POOL_TOKENS.WETH, 18);
      const virtualBalance = await this.tokenService.getTokenBalance(POOL_TOKENS.VIRTUAL, 18);

      // Step 5: Approve tokens for adding liquidity
      await this.updateStep(steps[4], 'executing', onStepUpdate);
      await Promise.all([
        this.tokenService.approveToken(POOL_TOKENS.WETH, AERODROME_ADDRESSES.router, wethBalance),
        this.tokenService.approveToken(POOL_TOKENS.VIRTUAL, AERODROME_ADDRESSES.router, virtualBalance)
      ]);
      await this.updateStep(steps[4], 'completed', onStepUpdate);

      // Step 6: Add liquidity
      await this.updateStep(steps[5], 'executing', onStepUpdate);
      const addLPTx = await this.aerodromeService.addLiquidity(wethBalance, virtualBalance, slippage);
      await this.updateStep(steps[5], 'completed', onStepUpdate, addLPTx);

      // Get LP token balance
      const lpBalance = await this.aerodromeService.getLPTokenBalance();

      // Step 7: Approve LP tokens for staking
      await this.updateStep(steps[6], 'executing', onStepUpdate);
      const approveTx3 = await this.tokenService.approveToken(
        AERODROME_ADDRESSES.pool,
        AERODROME_ADDRESSES.gauge,
        lpBalance
      );
      await this.updateStep(steps[6], 'completed', onStepUpdate, approveTx3);

      // Step 8: Stake LP tokens
      await this.updateStep(steps[7], 'executing', onStepUpdate);
      const stakeTx = await this.aerodromeService.stakeLPTokens(lpBalance);
      await this.updateStep(steps[7], 'completed', onStepUpdate, stakeTx);

      // Create position record
      const position: LPPosition = {
        id: positionId,
        user: userAddress,
        lpTokens: lpBalance,
        stakedAmount: lpBalance,
        timestamp: Date.now(),
        initialUSDC: usdcAmount
      };

      this.positions.set(positionId, position);
      console.log(`LP deposit completed for position ${positionId}`);
      
      return position;

    } catch (error) {
      console.error('LP deposit failed:', error);
      
      // Mark current step as failed
      const currentStep = steps.find(s => s.status === 'executing');
      if (currentStep) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        await this.updateStep(currentStep, 'failed', onStepUpdate, undefined, errorMessage);
      }
      
      // Attempt recovery
      await this.recoverFromDepositFailure(userAddress, usdcAmount);
      throw error;
    }
  }

  async withdrawLP(
    positionId: string,
    slippage: number = 0.5,
    onStepUpdate?: (step: TransactionStep) => void
  ): Promise<string> {
    const position = this.positions.get(positionId);
    if (!position) {
      throw new Error(`Position ${positionId} not found`);
    }

    const steps: TransactionStep[] = [
      { id: 'unstake', name: 'Unstaking LP tokens from gauge', status: 'pending' },
      { id: 'approve', name: 'Approving LP tokens for removal', status: 'pending' },
      { id: 'removeLP', name: 'Removing liquidity from pool', status: 'pending' },
      { id: 'approveSwaps', name: 'Approving tokens for swaps', status: 'pending' },
      { id: 'swap1', name: 'Swapping WETH to USDC', status: 'pending' },
      { id: 'swap2', name: 'Swapping VIRTUAL to USDC', status: 'pending' },
      { id: 'transfer', name: 'Sending USDC to user', status: 'pending' }
    ];

    try {
      // Step 1: Unstake LP tokens
      await this.updateStep(steps[0], 'executing', onStepUpdate);
      const unstakeTx = await this.aerodromeService.unstakeLPTokens(position.stakedAmount);
      await this.updateStep(steps[0], 'completed', onStepUpdate, unstakeTx);

      // Step 2: Approve LP tokens for removal
      await this.updateStep(steps[1], 'executing', onStepUpdate);
      const approveTx1 = await this.tokenService.approveToken(
        AERODROME_ADDRESSES.pool,
        AERODROME_ADDRESSES.router,
        position.lpTokens
      );
      await this.updateStep(steps[1], 'completed', onStepUpdate, approveTx1);

      // Step 3: Remove liquidity
      await this.updateStep(steps[2], 'executing', onStepUpdate);
      const removeTx = await this.aerodromeService.removeLiquidity(position.lpTokens, slippage);
      await this.updateStep(steps[2], 'completed', onStepUpdate, removeTx);

      // Get token balances after liquidity removal
      const wethBalance = await this.tokenService.getTokenBalance(POOL_TOKENS.WETH, 18);
      const virtualBalance = await this.tokenService.getTokenBalance(POOL_TOKENS.VIRTUAL, 18);

      // Step 4: Approve tokens for swapping
      await this.updateStep(steps[3], 'executing', onStepUpdate);
      await Promise.all([
        this.tokenService.approveToken(POOL_TOKENS.WETH, AERODROME_ADDRESSES.router, wethBalance),
        this.tokenService.approveToken(POOL_TOKENS.VIRTUAL, AERODROME_ADDRESSES.router, virtualBalance)
      ]);
      await this.updateStep(steps[3], 'completed', onStepUpdate);

      // Step 5: Swap WETH to USDC
      await this.updateStep(steps[4], 'executing', onStepUpdate);
      const swapTx1 = await this.aerodromeService.swapWETHToUSDC(wethBalance, slippage);
      await this.updateStep(steps[4], 'completed', onStepUpdate, swapTx1);

      // Step 6: Swap VIRTUAL to USDC
      await this.updateStep(steps[5], 'executing', onStepUpdate);
      const swapTx2 = await this.aerodromeService.swapVIRTUALToUSDC(virtualBalance, slippage);
      await this.updateStep(steps[5], 'completed', onStepUpdate, swapTx2);

      // Step 7: Send consolidated USDC to user
      await this.updateStep(steps[6], 'executing', onStepUpdate);
      const finalUSDCBalance = await this.tokenService.getTokenBalance(POOL_TOKENS.USDC, 6);
      const transferTx = await this.tokenService.transferToken(
        POOL_TOKENS.USDC,
        position.user,
        finalUSDCBalance,
        6
      );
      await this.updateStep(steps[6], 'completed', onStepUpdate, transferTx);

      // Remove position from tracking
      this.positions.delete(positionId);
      
      console.log(`LP withdrawal completed for position ${positionId}`);
      console.log(`Final USDC amount: ${ethers.formatUnits(finalUSDCBalance, 6)}`);
      
      return ethers.formatUnits(finalUSDCBalance, 6);

    } catch (error) {
      console.error('LP withdrawal failed:', error);
      
      const currentStep = steps.find(s => s.status === 'executing');
      if (currentStep) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        await this.updateStep(currentStep, 'failed', onStepUpdate, undefined, errorMessage);
      }
      
      throw error;
    }
  }

  // Enhanced method for handling actual USDC deposits from users
  async handleUserDeposit(
    userAddress: string,
    usdcAmount: string,
    slippage: number = 0.5,
    onStepUpdate?: (step: TransactionStep) => void
  ): Promise<LPPosition> {
    console.log(`Handling user deposit: ${userAddress} -> ${ethers.formatUnits(usdcAmount, 6)} USDC`);
    
    // Check if agent has sufficient ETH for gas
    const ethBalance = await this.walletService.getAgentBalance();
    if (parseFloat(ethBalance) < 0.01) {
      throw new Error('Agent has insufficient ETH for gas fees. Please fund the agent wallet.');
    }
    
    // Check if agent has sufficient USDC (in real implementation, this would be a transferFrom)
    const agentUSDCBalance = await this.tokenService.getTokenBalance(POOL_TOKENS.USDC, 6);
    if (BigInt(agentUSDCBalance) < BigInt(usdcAmount)) {
      throw new Error(`Agent has insufficient USDC. Required: ${ethers.formatUnits(usdcAmount, 6)}, Available: ${ethers.formatUnits(agentUSDCBalance, 6)}`);
    }
    
    return this.depositLP(userAddress, usdcAmount, slippage, onStepUpdate);
  }

  // Method to simulate user depositing USDC to agent
  async simulateUserDeposit(
    userAddress: string,
    usdcAmount: string
  ): Promise<string> {
    console.log(`Simulating user deposit of ${ethers.formatUnits(usdcAmount, 6)} USDC to agent`);
    
    // In a real implementation, this would be a transferFrom call
    // For demo purposes, we'll just log the action
    console.log(`User ${userAddress} would transfer ${ethers.formatUnits(usdcAmount, 6)} USDC to agent wallet`);
    
    return '0x'; // Simulated transaction hash
  }

  private async updateStep(
    step: TransactionStep,
    status: 'executing' | 'completed' | 'failed',
    onStepUpdate?: (step: TransactionStep) => void,
    txHash?: string,
    error?: string
  ): Promise<void> {
    step.status = status;
    if (txHash) step.txHash = txHash;
    if (error) step.error = error;
    
    if (onStepUpdate) {
      onStepUpdate({ ...step });
    }
    
    console.log(`Step ${step.id}: ${step.name} - ${status}`);
  }

  private async recoverFromDepositFailure(userAddress: string, originalAmount: string): Promise<void> {
    console.log('Attempting to recover from deposit failure...');
    
    try {
      // Check balances and return any tokens to user
      const usdcBalance = await this.tokenService.getTokenBalance(POOL_TOKENS.USDC, 6);
      const wethBalance = await this.tokenService.getTokenBalance(POOL_TOKENS.WETH, 18);
      const virtualBalance = await this.tokenService.getTokenBalance(POOL_TOKENS.VIRTUAL, 18);
      
      // Return USDC if we have any
      if (BigInt(usdcBalance) > 0n) {
        await this.tokenService.transferToken(POOL_TOKENS.USDC, userAddress, usdcBalance, 6);
        console.log(`Returned ${ethers.formatUnits(usdcBalance, 6)} USDC to user`);
      }
      
      // Convert other tokens back to USDC if possible
      if (BigInt(wethBalance) > 0n) {
        console.log(`Converting ${ethers.formatUnits(wethBalance, 18)} WETH back to USDC for user`);
        await this.tokenService.approveToken(POOL_TOKENS.WETH, AERODROME_ADDRESSES.router, wethBalance);
        await this.aerodromeService.swapWETHToUSDC(wethBalance, 2.0); // Higher slippage for recovery
        
        const recoveredUSDC = await this.tokenService.getTokenBalance(POOL_TOKENS.USDC, 6);
        if (BigInt(recoveredUSDC) > 0n) {
          await this.tokenService.transferToken(POOL_TOKENS.USDC, userAddress, recoveredUSDC, 6);
          console.log(`Returned ${ethers.formatUnits(recoveredUSDC, 6)} USDC (from WETH conversion) to user`);
        }
      }
      
      if (BigInt(virtualBalance) > 0n) {
        console.log(`Converting ${ethers.formatUnits(virtualBalance, 18)} VIRTUAL back to USDC for user`);
        await this.tokenService.approveToken(POOL_TOKENS.VIRTUAL, AERODROME_ADDRESSES.router, virtualBalance);
        await this.aerodromeService.swapVIRTUALToUSDC(virtualBalance, 2.0); // Higher slippage for recovery
        
        const recoveredUSDC = await this.tokenService.getTokenBalance(POOL_TOKENS.USDC, 6);
        if (BigInt(recoveredUSDC) > 0n) {
          await this.tokenService.transferToken(POOL_TOKENS.USDC, userAddress, recoveredUSDC, 6);
          console.log(`Returned ${ethers.formatUnits(recoveredUSDC, 6)} USDC (from VIRTUAL conversion) to user`);
        }
      }
      
      console.log('Recovery completed - remaining funds returned to user');
      
    } catch (recoveryError) {
      console.error('Recovery failed:', recoveryError);
      // In production, this would trigger an alert for manual intervention
    }
  }

  async getPosition(positionId: string): Promise<LPPosition | null> {
    return this.positions.get(positionId) || null;
  }

  async getAllPositions(): Promise<LPPosition[]> {
    return Array.from(this.positions.values());
  }

  async getAgentStatus(): Promise<{
    address: string;
    ethBalance: string;
    usdcBalance: string;
    wethBalance: string;
    virtualBalance: string;
    lpBalance: string;
    stakedBalance: string;
    totalPositions: number;
  }> {
    const agentAddress = this.walletService.getAgentWallet().address;
    
    return {
      address: agentAddress,
      ethBalance: await this.walletService.getAgentBalance(),
      usdcBalance: await this.walletService.getTokenBalance(POOL_TOKENS.USDC, 6),
      wethBalance: await this.walletService.getTokenBalance(POOL_TOKENS.WETH, 18),
      virtualBalance: await this.walletService.getTokenBalance(POOL_TOKENS.VIRTUAL, 18),
      lpBalance: await this.aerodromeService.getLPTokenBalance(),
      stakedBalance: await this.aerodromeService.getStakedBalance(),
      totalPositions: this.positions.size
    };
  }

  // Method to check if agent is ready for operations
  async isAgentReady(): Promise<{ ready: boolean; issues: string[] }> {
    const issues: string[] = [];
    
    try {
      const ethBalance = await this.walletService.getAgentBalance();
      if (parseFloat(ethBalance) < 0.01) {
        issues.push('Insufficient ETH for gas fees');
      }
      
      const network = await this.walletService.getProvider().getNetwork();
      if (Number(network.chainId) !== 8453) {
        issues.push('Wrong network - expected Base mainnet');
      }
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      issues.push(`Network error: ${errorMessage}`);
    }
    
    return {
      ready: issues.length === 0,
      issues
    };
  }
}