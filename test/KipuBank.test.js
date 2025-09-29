const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("KipuBank Contract", function () {
  let KipuBank;
  let kipuBank;
  let owner;
  let user1;
  let user2;
  let withdrawalLimit;

  beforeEach(async function () {
    // Get signers
    [owner, user1, user2] = await ethers.getSigners();
    
    // Set withdrawal limit to 5 ETH for testing
    withdrawalLimit = ethers.utils.parseEther("5");
    
    // Deploy contract
    KipuBank = await ethers.getContractFactory("KipuBank");
    kipuBank = await KipuBank.deploy(withdrawalLimit);
    await kipuBank.deployed();
  });

  describe("Deployment", function () {
    it("Should deploy with correct withdrawal limit", async function () {
      expect(await kipuBank.WITHDRAWAL_LIMIT()).to.equal(withdrawalLimit);
    });

    it("Should deploy with correct bank capacity", async function () {
      const expectedCap = ethers.utils.parseEther("1000");
      expect(await kipuBank.BANK_CAP()).to.equal(expectedCap);
    });

    it("Should initialize with zero balances and counters", async function () {
      expect(await kipuBank.totalDeposits()).to.equal(0);
      expect(await kipuBank.totalWithdrawals()).to.equal(0);
      expect(await kipuBank.totalBankBalance()).to.equal(0);
    });
  });

  describe("Deposits", function () {
    it("Should allow users to deposit ETH", async function () {
      const depositAmount = ethers.utils.parseEther("1");
      
      await expect(kipuBank.connect(user1).deposit({ value: depositAmount }))
        .to.emit(kipuBank, "Deposit")
        .withArgs(user1.address, depositAmount, depositAmount);
      
      expect(await kipuBank.getBalance(user1.address)).to.equal(depositAmount);
      expect(await kipuBank.totalDeposits()).to.equal(1);
      expect(await kipuBank.totalBankBalance()).to.equal(depositAmount);
    });

    it("Should revert on zero deposit", async function () {
      await expect(kipuBank.connect(user1).deposit({ value: 0 }))
        .to.be.revertedWithCustomError(kipuBank, "ZeroDepositAmount");
    });

    it("Should revert when exceeding bank capacity", async function () {
      const largeAmount = ethers.utils.parseEther("1001"); // Exceeds 1000 ETH cap
      
      await expect(kipuBank.connect(user1).deposit({ value: largeAmount }))
        .to.be.revertedWithCustomError(kipuBank, "BankCapacityExceeded");
    });

    it("Should allow multiple users to deposit", async function () {
      const amount1 = ethers.utils.parseEther("2");
      const amount2 = ethers.utils.parseEther("3");
      
      await kipuBank.connect(user1).deposit({ value: amount1 });
      await kipuBank.connect(user2).deposit({ value: amount2 });
      
      expect(await kipuBank.getBalance(user1.address)).to.equal(amount1);
      expect(await kipuBank.getBalance(user2.address)).to.equal(amount2);
      expect(await kipuBank.totalDeposits()).to.equal(2);
      expect(await kipuBank.totalBankBalance()).to.equal(amount1.add(amount2));
    });
  });

  describe("Withdrawals", function () {
    beforeEach(async function () {
      // Deposit some ETH first
      const depositAmount = ethers.utils.parseEther("10");
      await kipuBank.connect(user1).deposit({ value: depositAmount });
    });

    it("Should allow users to withdraw within limit", async function () {
      const withdrawAmount = ethers.utils.parseEther("3");
      const initialBalance = await kipuBank.getBalance(user1.address);
      
      await expect(kipuBank.connect(user1).withdraw(withdrawAmount))
        .to.emit(kipuBank, "Withdrawal")
        .withArgs(user1.address, withdrawAmount, initialBalance.sub(withdrawAmount));
      
      expect(await kipuBank.getBalance(user1.address)).to.equal(initialBalance.sub(withdrawAmount));
      expect(await kipuBank.totalWithdrawals()).to.equal(1);
    });

    it("Should revert on zero withdrawal", async function () {
      await expect(kipuBank.connect(user1).withdraw(0))
        .to.be.revertedWithCustomError(kipuBank, "ZeroWithdrawalAmount");
    });

    it("Should revert when exceeding withdrawal limit", async function () {
      const excessiveAmount = ethers.utils.parseEther("6"); // Exceeds 5 ETH limit
      
      await expect(kipuBank.connect(user1).withdraw(excessiveAmount))
        .to.be.revertedWithCustomError(kipuBank, "WithdrawalExceedsLimit");
    });

    it("Should revert when withdrawing more than balance", async function () {
      const userBalance = await kipuBank.getBalance(user1.address);
      const excessiveAmount = userBalance.add(ethers.utils.parseEther("1"));
      
      await expect(kipuBank.connect(user1).withdraw(excessiveAmount))
        .to.be.revertedWithCustomError(kipuBank, "InsufficientBalance");
    });

    it("Should revert when user has no balance", async function () {
      const withdrawAmount = ethers.utils.parseEther("1");
      
      await expect(kipuBank.connect(user2).withdraw(withdrawAmount))
        .to.be.revertedWithCustomError(kipuBank, "InsufficientBalance");
    });
  });

  describe("View Functions", function () {
    beforeEach(async function () {
      await kipuBank.connect(user1).deposit({ value: ethers.utils.parseEther("5") });
      await kipuBank.connect(user2).deposit({ value: ethers.utils.parseEther("3") });
      await kipuBank.connect(user1).withdraw(ethers.utils.parseEther("2"));
    });

    it("Should return correct user balance", async function () {
      const expectedBalance = ethers.utils.parseEther("3"); // 5 - 2
      expect(await kipuBank.getBalance(user1.address)).to.equal(expectedBalance);
    });

    it("Should return correct caller balance", async function () {
      const expectedBalance = ethers.utils.parseEther("3"); // 5 - 2
      expect(await kipuBank.connect(user1).getMyBalance()).to.equal(expectedBalance);
    });

    it("Should return correct bank statistics", async function () {
      const stats = await kipuBank.getBankStats();
      const expectedBankBalance = ethers.utils.parseEther("6"); // 3 + 3
      const expectedRemainingCapacity = ethers.utils.parseEther("994"); // 1000 - 6
      
      expect(stats.bankBalance).to.equal(expectedBankBalance);
      expect(stats.depositsCount).to.equal(2);
      expect(stats.withdrawalsCount).to.equal(1);
      expect(stats.remainingCapacity).to.equal(expectedRemainingCapacity);
    });
  });

  describe("Edge Cases", function () {
    it("Should handle maximum bank capacity correctly", async function () {
      const maxAmount = ethers.utils.parseEther("1000");
      
      // This should work
      await kipuBank.connect(user1).deposit({ value: maxAmount });
      expect(await kipuBank.totalBankBalance()).to.equal(maxAmount);
      
      // This should fail
      await expect(kipuBank.connect(user2).deposit({ value: 1 }))
        .to.be.revertedWithCustomError(kipuBank, "BankCapacityExceeded");
    });

    it("Should handle exact withdrawal limit", async function () {
      await kipuBank.connect(user1).deposit({ value: ethers.utils.parseEther("10") });
      
      // Withdraw exactly at the limit
      await expect(kipuBank.connect(user1).withdraw(withdrawalLimit))
        .to.not.be.reverted;
    });

    it("Should handle multiple operations correctly", async function () {
      // Deposit
      await kipuBank.connect(user1).deposit({ value: ethers.utils.parseEther("10") });
      
      // Withdraw
      await kipuBank.connect(user1).withdraw(ethers.utils.parseEther("3") });
      
      // Deposit again
      await kipuBank.connect(user1).deposit({ value: ethers.utils.parseEther("2") });
      
      // Final balance should be 10 - 3 + 2 = 9 ETH
      const expectedBalance = ethers.utils.parseEther("9");
      expect(await kipuBank.getBalance(user1.address)).to.equal(expectedBalance);
    });
  });
});
