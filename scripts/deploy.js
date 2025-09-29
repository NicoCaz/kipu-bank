const { ethers } = require("hardhat");

async function main() {
  console.log("🚀 Starting KipuBank deployment...\n");

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  
  console.log("📝 Deployment details:");
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", ethers.utils.formatEther(await deployer.getBalance()), "ETH");
  
  // Set withdrawal limit to 10 ETH (can be customized)
  const withdrawalLimit = ethers.utils.parseEther("10");
  
  console.log("Withdrawal limit:", ethers.utils.formatEther(withdrawalLimit), "ETH");
  console.log("Bank capacity: 1000 ETH (hardcoded in contract)\n");

  // Deploy the contract
  console.log("⏳ Deploying KipuBank contract...");
  const KipuBank = await ethers.getContractFactory("KipuBank");
  const kipuBank = await KipuBank.deploy(withdrawalLimit);

  await kipuBank.deployed();

  console.log("\n✅ Deployment successful!");
  console.log("📍 Contract deployed to:", kipuBank.address);
  console.log("🔧 Withdrawal limit:", ethers.utils.formatEther(withdrawalLimit), "ETH");
  console.log("🏦 Bank capacity:", "1000 ETH");

  // Display transaction details
  console.log("\n📊 Transaction details:");
  console.log("Transaction hash:", kipuBank.deployTransaction.hash);
  console.log("Gas used:", kipuBank.deployTransaction.gasLimit.toString());
  console.log("Gas price:", ethers.utils.formatUnits(kipuBank.deployTransaction.gasPrice, "gwei"), "gwei");

  // Get network info
  const network = await ethers.provider.getNetwork();
  console.log("\n🌐 Network info:");
  console.log("Chain ID:", network.chainId);
  console.log("Network name:", network.name);

  // Verification instructions
  console.log("\n🔍 To verify on Etherscan, run:");
  console.log(`npx hardhat verify --network ${network.name} ${kipuBank.address} "${withdrawalLimit}"`);

  console.log("\n🎉 Deployment completed successfully!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:");
    console.error(error);
    process.exit(1);
  });
