# KipuBank 🏦

A secure personal vault smart contract where users can deposit and withdraw ETH with built-in transaction limits and global capacity controls.

## 📋 Description

KipuBank is a decentralized vault system that allows users to:

- Deposit ETH into their personal vault
- Withdraw funds with per-transaction limits
- Track deposit and withdrawal statistics
- Operate within a global bank capacity limit

The contract implements robust security measures including the checks-effects-interactions pattern, custom errors, and comprehensive event logging.

## ✨ Features

### Core Functionality

- **Personal Vaults**: Each user has their own isolated vault for ETH storage
- **Withdrawal Limits**: Configurable per-transaction withdrawal limits (set at deployment)
- **Bank Capacity**: Global limit of 1,000 ETH total deposits
- **Statistics Tracking**: Comprehensive tracking of deposits, withdrawals, and balances

### Security Features

- **Custom Errors**: Gas-efficient error handling with descriptive messages
- **CEI Pattern**: Follows checks-effects-interactions for reentrancy protection
- **Safe Transfers**: Secure ETH transfer mechanism
- **Input Validation**: Comprehensive validation through modifiers

### Events & Monitoring

- `Deposit`: Emitted when users deposit ETH
- `Withdrawal`: Emitted when users withdraw ETH
- Real-time balance and statistics tracking

## 🏗️ Contract Architecture

### State Variables

- `WITHDRAWAL_LIMIT` (immutable): Maximum withdrawal per transaction
- `BANK_CAP` (constant): Maximum total bank capacity (1,000 ETH)
- `_balances` (mapping): User vault balances
- `totalDeposits`: Count of all deposits
- `totalWithdrawals`: Count of all withdrawals
- `totalBankBalance`: Total ETH in the bank

### Functions

- `deposit()`: Deposit ETH to personal vault
- `withdraw(uint256)`: Withdraw ETH from vault (with limits)
- `getBalance(address)`: View any user's balance
- `getMyBalance()`: View caller's balance
- `getBankStats()`: Get comprehensive bank statistics

## 🚀 Deployment Instructions

### Prerequisites

1. Install [Node.js](https://nodejs.org/) (v16 or higher)
2. Install [Hardhat](https://hardhat.org/) or [Foundry](https://getfoundry.sh/)
3. Get testnet ETH from a faucet

### Using Hardhat

1. **Initialize the project:**

```bash
npm init -y
npm install --save-dev hardhat @nomiclabs/hardhat-ethers ethers
npx hardhat
```

2. **Configure `hardhat.config.js`:**

```javascript
require("@nomiclabs/hardhat-ethers");

module.exports = {
  solidity: "0.8.19",
  networks: {
    sepolia: {
      url: "https://sepolia.infura.io/v3/YOUR-PROJECT-ID",
      accounts: ["YOUR-PRIVATE-KEY"],
    },
  },
};
```

3. **Create deployment script (`scripts/deploy.js`):**

```javascript
async function main() {
  const [deployer] = await ethers.getSigners();

  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", (await deployer.getBalance()).toString());

  // Set withdrawal limit to 10 ETH
  const withdrawalLimit = ethers.utils.parseEther("10");

  const KipuBank = await ethers.getContractFactory("KipuBank");
  const kipuBank = await KipuBank.deploy(withdrawalLimit);

  await kipuBank.deployed();

  console.log("KipuBank deployed to:", kipuBank.address);
  console.log(
    "Withdrawal limit:",
    ethers.utils.formatEther(withdrawalLimit),
    "ETH"
  );
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
```

4. **Deploy to testnet:**

```bash
npx hardhat run scripts/deploy.js --network sepolia
```

### Using Foundry

1. **Initialize Foundry project:**

```bash
forge init
cp contracts/KipuBank.sol src/
```

2. **Deploy to testnet:**

```bash
# Set withdrawal limit to 10 ETH (10000000000000000000 wei)
forge create --rpc-url https://sepolia.infura.io/v3/YOUR-PROJECT-ID \
    --private-key YOUR-PRIVATE-KEY \
    --constructor-args 10000000000000000000 \
    src/KipuBank.sol:KipuBank
```

## 🔧 How to Interact with the Contract

### Web3.js Example

```javascript
const Web3 = require('web3');
const web3 = new Web3('https://sepolia.infura.io/v3/YOUR-PROJECT-ID');

const contractAddress = 'YOUR-DEPLOYED-CONTRACT-ADDRESS';
const abi = [...]; // Copy from compilation artifacts

const contract = new web3.eth.Contract(abi, contractAddress);

// Deposit 1 ETH
await contract.methods.deposit().send({
  from: userAddress,
  value: web3.utils.toWei('1', 'ether'),
  gas: 100000
});

// Withdraw 0.5 ETH
await contract.methods.withdraw(web3.utils.toWei('0.5', 'ether')).send({
  from: userAddress,
  gas: 100000
});

// Check balance
const balance = await contract.methods.getMyBalance().call();
console.log('My balance:', web3.utils.fromWei(balance, 'ether'), 'ETH');
```

### Ethers.js Example

```javascript
const { ethers } = require("ethers");

const provider = new ethers.providers.JsonRpcProvider(
  "https://sepolia.infura.io/v3/YOUR-PROJECT-ID"
);
const wallet = new ethers.Wallet("YOUR-PRIVATE-KEY", provider);
const contract = new ethers.Contract(contractAddress, abi, wallet);

// Deposit 1 ETH
const depositTx = await contract.deposit({
  value: ethers.utils.parseEther("1.0"),
});
await depositTx.wait();

// Withdraw 0.5 ETH
const withdrawTx = await contract.withdraw(ethers.utils.parseEther("0.5"));
await withdrawTx.wait();

// Get bank statistics
const stats = await contract.getBankStats();
console.log("Bank balance:", ethers.utils.formatEther(stats.bankBalance));
console.log("Total deposits:", stats.depositsCount.toString());
```

## 📊 Contract Verification

### On Etherscan (Sepolia)

1. **Go to [Sepolia Etherscan](https://sepolia.etherscan.io/)**
2. **Navigate to your contract address**
3. **Click "Contract" tab → "Verify and Publish"**
4. **Fill in the details:**
   - Compiler Type: Solidity (Single file)
   - Compiler Version: v0.8.19
   - License: MIT
5. **Paste the contract source code**
6. **Add constructor arguments (ABI-encoded withdrawal limit)**

### Using Hardhat

```bash
npx hardhat verify --network sepolia DEPLOYED_ADDRESS "WITHDRAWAL_LIMIT_IN_WEI"
```

### Using Foundry

```bash
forge verify-contract \
    --chain-id 11155111 \
    --num-of-optimizations 200 \
    --constructor-args $(cast abi-encode "constructor(uint256)" 10000000000000000000) \
    DEPLOYED_ADDRESS \
    src/KipuBank.sol:KipuBank \
    YOUR_ETHERSCAN_API_KEY
```

## 🛡️ Security Features

### Implemented Security Measures

1. **Checks-Effects-Interactions Pattern**

   - All state changes occur before external calls
   - Prevents reentrancy attacks

2. **Custom Errors**

   - Gas-efficient error handling
   - Clear error messages for debugging

3. **Input Validation**

   - Comprehensive validation through modifiers
   - Zero-amount protection
   - Balance and limit checks

4. **Safe Transfers**

   - Uses low-level `call` with success verification
   - Reverts on transfer failure

5. **Immutable/Constant Variables**
   - Gas-efficient storage for fixed values
   - Prevents unauthorized modifications

### Potential Risks & Mitigations

- **Integer Overflow**: Mitigated by Solidity 0.8+ built-in checks
- **Reentrancy**: Mitigated by CEI pattern and state updates before external calls
- **Access Control**: Contract is permissionless by design; all users have equal access
- **Front-running**: Users should be aware of MEV in withdrawal transactions

## 📈 Gas Estimates

| Function         | Estimated Gas |
| ---------------- | ------------- |
| `deposit()`      | ~50,000       |
| `withdraw()`     | ~35,000       |
| `getBalance()`   | ~2,500        |
| `getBankStats()` | ~3,000        |

## 🧪 Testing

### Sample Test Suite (Hardhat)

```javascript
describe("KipuBank", function () {
  it("Should deploy with correct withdrawal limit", async function () {
    const withdrawalLimit = ethers.utils.parseEther("10");
    const KipuBank = await ethers.getContractFactory("KipuBank");
    const kipuBank = await KipuBank.deploy(withdrawalLimit);

    expect(await kipuBank.WITHDRAWAL_LIMIT()).to.equal(withdrawalLimit);
  });

  it("Should allow deposits and track balances", async function () {
    const depositAmount = ethers.utils.parseEther("1");
    await kipuBank.deposit({ value: depositAmount });

    expect(await kipuBank.getMyBalance()).to.equal(depositAmount);
  });
});
```

## 📄 License

MIT License - see LICENSE file for details.

## 🔗 Links

- **Contract Address**: `[TO BE DEPLOYED]`
- **Etherscan**: `[TO BE VERIFIED]`
- **Repository**: `https://github.com/YOUR-USERNAME/kipu-bank`

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## ⚠️ Disclaimer

This contract is for educational and demonstration purposes. Conduct thorough testing and auditing before using in production environments.
