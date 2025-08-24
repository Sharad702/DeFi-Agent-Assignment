# DeFi Agent: Aerodrome WETH-VIRTUAL LP Automation

A sophisticated TypeScript-based DeFi agent that automates liquidity provision (LP) operations in the Aerodrome WETH-VIRTUAL pool on Base chain. The agent manages the entire LP lifecycle from USDC deposits to staked LP tokens and back to USDC withdrawals.

## 🚀 Features

### Core Functionality
- **Automated LP Management**: Complete automation of liquidity provision and withdrawal
- **Agent Wallet**: Dedicated wallet for executing all transactions
- **Gas Management**: Automatic gas fee handling and optimization
- **Error Recovery**: Robust error handling with automatic refund mechanisms
- **Transaction Batching**: Optimized transaction execution

### LP Operations
- **Deposit Flow**: USDC → WETH/VIRTUAL → LP → Staking
- **Withdrawal Flow**: Unstaking → LP Removal → WETH/VIRTUAL → USDC
- **Slippage Protection**: Configurable tolerance (0.1-5%)
- **Position Tracking**: Real-time monitoring of all LP positions

### Advanced Features
- **Concentrated Liquidity Support**: Framework for volatile pool management
- **Active Liquidity Management**: Position rebalancing capabilities
- **Fee Collection**: Automated fee harvesting from LP positions
- **Price Range Optimization**: Dynamic tick range calculations

## 🏗️ Architecture

### Services
- **LPAgent**: Main orchestration service for LP operations
- **WalletService**: Agent wallet management and transaction handling
- **TokenService**: Token operations (approvals, transfers, balances)
- **AerodromeService**: Aerodrome protocol interactions
- **ConcentratedLPService**: Concentrated liquidity operations

### Components
- **AgentStatus**: Real-time agent status and balance monitoring
- **LPInterface**: User interface for LP operations
- **TransactionProgress**: Step-by-step transaction tracking
- **PositionCard**: Individual position management

## 🛠️ Setup

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Base mainnet RPC access
- ETH for gas fees

### Installation
```bash
# Clone the repository
git clone <repository-url>
cd project-3

# Install dependencies
npm install

# Start development server
npm run dev
```

### Configuration
The agent requires a private key for the agent wallet. You can:

1. **Generate a new wallet**: Use the "Generate" button in the UI
2. **Import existing wallet**: Provide a private key for an existing wallet
3. **Fund the wallet**: Ensure the agent wallet has sufficient ETH for gas fees

## 📱 Usage

### 1. Initialize Agent
1. Enter or generate a private key for the agent wallet
2. Click "Initialize Agent"
3. Wait for the agent to connect to Base mainnet

### 2. LP Deposit
1. **Simulate Mode**: Test the deposit process (requires agent to have USDC)
2. **Actual Mode**: Handle real user deposits (requires user approval)
3. Enter user address and USDC amount
4. Configure slippage tolerance
5. Execute deposit

### 3. LP Withdrawal
1. Select a position to withdraw
2. Configure slippage tolerance
3. Execute withdrawal
4. Receive consolidated USDC

### 4. Monitor Positions
- View all active LP positions
- Monitor staked amounts and rewards
- Track transaction history

## 🔧 Technical Details

### Smart Contracts
- **Router**: `0xcF77a3Ba9A5CA399B7c97c74d54e5b1Beb874E43`
- **Factory**: `0x420DD381b31aEf6683db6B902084cB0FFECe40Da`
- **Gauge**: `0x519BBD1Dd8C6A94C46080E24f316c14Ee758C025`
- **Pool**: `0x6cDcb1C4A4D1C3C6d054b27AC5B77e89eAFb971d`

### Token Addresses
- **USDC**: `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`
- **WETH**: `0x4200000000000000000000000000000000000006`
- **VIRTUAL**: `0x0b3e328455c4059eeb9e3f84b5543f74e24e7e1b`

### Gas Optimization
- **Base Gas Limits**: Optimized for Base chain operations
- **Batch Transactions**: Multiple operations in single transactions
- **Gas Price Management**: Dynamic gas price adjustment

## 🚨 Security Features

### Error Recovery
- **Automatic Refunds**: Failed operations trigger automatic USDC returns
- **Token Recovery**: Converts partial positions back to USDC
- **Transaction Rollback**: Comprehensive error handling and recovery

### Slippage Protection
- **Configurable Tolerance**: 0.1% to 5.0% slippage protection
- **Price Impact Monitoring**: Real-time price impact calculations
- **Transaction Abort**: Automatic abortion on excessive slippage

### Wallet Security
- **Private Key Management**: Secure private key handling
- **Transaction Signing**: Agent signs all transactions
- **Balance Monitoring**: Continuous balance and gas monitoring

## 🔮 Future Enhancements

### Smart Wallet Integration
- **Account Abstraction**: Support for bundlers and paymasters
- **Gasless Transactions**: User experience improvements
- **Multi-signature Support**: Enhanced security options

### Advanced LP Management
- **Dynamic Rebalancing**: Automatic position rebalancing
- **Yield Optimization**: Maximize LP rewards and fees
- **Risk Management**: Advanced risk assessment and mitigation

### Analytics & Monitoring
- **Performance Metrics**: ROI and APY tracking
- **Historical Data**: Transaction and position history
- **Alert System**: Real-time notifications and alerts

## 🐛 Troubleshooting

### Common Issues
1. **Insufficient Gas**: Fund the agent wallet with ETH
2. **Network Issues**: Ensure connection to Base mainnet
3. **Token Approvals**: Check token allowance settings
4. **Slippage Errors**: Adjust slippage tolerance

### Debug Mode
Enable debug logging in the browser console for detailed transaction information.

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## ⚠️ Disclaimer

This software is for educational and demonstration purposes. Use at your own risk. The authors are not responsible for any financial losses incurred through the use of this software.

## 📞 Support

For support and questions:
- Create an issue in the repository
- Check the documentation
- Review the code comments

---

**Built with ❤️ for the DeFi community**
