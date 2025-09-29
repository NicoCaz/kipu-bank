// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title KipuBank
 * @dev A personal vault contract where users can deposit and withdraw ETH with limits
 * @author NicoCaz
 * @notice This contract allows users to deposit ETH and withdraw with transaction limits
 */
contract KipuBank {
    /*//////////////////////////////////////////////////////////////
                                ERRORS
    //////////////////////////////////////////////////////////////*/

    /// @dev Thrown when deposit amount is zero
    error ZeroDepositAmount();

    /// @dev Thrown when withdrawal amount is zero
    error ZeroWithdrawalAmount();

    /// @dev Thrown when withdrawal amount exceeds the allowed limit per transaction
    error WithdrawalExceedsLimit();

    /// @dev Thrown when user tries to withdraw more than their balance
    error InsufficientBalance();

    /// @dev Thrown when total deposits would exceed the bank's capacity
    error BankCapacityExceeded();

    /// @dev Thrown when transfer fails
    error TransferFailed();

    /*//////////////////////////////////////////////////////////////
                                EVENTS
    //////////////////////////////////////////////////////////////*/

    /**
     * @dev Emitted when a user makes a deposit
     * @param user The address of the user making the deposit
     * @param amount The amount deposited in wei
     * @param newBalance The user's new balance after deposit
     */
    event Deposit(address indexed user, uint256 amount, uint256 newBalance);

    /**
     * @dev Emitted when a user makes a withdrawal
     * @param user The address of the user making the withdrawal
     * @param amount The amount withdrawn in wei
     * @param newBalance The user's remaining balance after withdrawal
     */
    event Withdrawal(address indexed user, uint256 amount, uint256 newBalance);

    /*//////////////////////////////////////////////////////////////
                            STATE VARIABLES
    //////////////////////////////////////////////////////////////*/

    /// @dev Maximum amount that can be withdrawn in a single transaction (immutable)
    uint256 public immutable WITHDRAWAL_LIMIT;

    /// @dev Maximum total capacity the bank can hold (constant)
    uint256 public constant BANK_CAP = 1000 ether;

    /// @dev Mapping from user address to their vault balance
    mapping(address => uint256) private _balances;

    /// @dev Total number of deposits made to the contract
    uint256 public totalDeposits;

    /// @dev Total number of withdrawals made from the contract
    uint256 public totalWithdrawals;

    /// @dev Total ETH currently stored in the bank
    uint256 public totalBankBalance;

    /*//////////////////////////////////////////////////////////////
                              CONSTRUCTOR
    //////////////////////////////////////////////////////////////*/

    /**
     * @dev Constructor sets the withdrawal limit for the contract
     * @param _withdrawalLimit Maximum amount that can be withdrawn per transaction
     */
    constructor(uint256 _withdrawalLimit) {
        WITHDRAWAL_LIMIT = _withdrawalLimit;
    }

    /*//////////////////////////////////////////////////////////////
                               MODIFIERS
    //////////////////////////////////////////////////////////////*/

    /**
     * @dev Modifier to check if the deposit amount is valid and doesn't exceed bank capacity
     * @param amount The amount being deposited
     */
    modifier validDeposit(uint256 amount) {
        if (amount == 0) revert ZeroDepositAmount();
        if (totalBankBalance + amount > BANK_CAP) revert BankCapacityExceeded();
        _;
    }

    /**
     * @dev Modifier to check if the withdrawal is valid
     * @param amount The amount being withdrawn
     */
    modifier validWithdrawal(uint256 amount) {
        if (amount == 0) revert ZeroWithdrawalAmount();
        if (amount > WITHDRAWAL_LIMIT) revert WithdrawalExceedsLimit();
        if (amount > _balances[msg.sender]) revert InsufficientBalance();
        _;
    }

    /*//////////////////////////////////////////////////////////////
                            EXTERNAL FUNCTIONS
    //////////////////////////////////////////////////////////////*/

    /**
     * @dev Allows users to deposit ETH into their personal vault
     * @notice Deposit ETH to your personal vault with bank capacity limits
     */
    function deposit() external payable validDeposit(msg.value) {
        // Effects: Update state before external interactions
        _balances[msg.sender] += msg.value;
        totalBankBalance += msg.value;
        totalDeposits++;

        // Emit event
        emit Deposit(msg.sender, msg.value, _balances[msg.sender]);
    }

    /**
     * @dev Allows users to withdraw ETH from their personal vault
     * @param amount The amount of ETH to withdraw (must be <= WITHDRAWAL_LIMIT)
     * @notice Withdraw ETH from your vault (limited per transaction)
     */
    function withdraw(uint256 amount) external validWithdrawal(amount) {
        // Effects: Update state before external interactions
        _balances[msg.sender] -= amount;
        totalBankBalance -= amount;
        totalWithdrawals++;

        // Interactions: External call at the end
        _safeTransfer(msg.sender, amount);

        // Emit event after successful transfer
        emit Withdrawal(msg.sender, amount, _balances[msg.sender]);
    }

    /**
     * @dev Get the balance of a specific user's vault
     * @param user The address of the user
     * @return The user's vault balance in wei
     */
    function getBalance(address user) external view returns (uint256) {
        return _balances[user];
    }

    /**
     * @dev Get the caller's vault balance
     * @return The caller's vault balance in wei
     */
    function getMyBalance() external view returns (uint256) {
        return _balances[msg.sender];
    }

    /**
     * @dev Get comprehensive bank statistics
     * @return bankBalance Total ETH in the bank
     * @return depositsCount Total number of deposits
     * @return withdrawalsCount Total number of withdrawals
     * @return remainingCapacity Remaining capacity before hitting the bank cap
     */
    function getBankStats()
        external
        view
        returns (
            uint256 bankBalance,
            uint256 depositsCount,
            uint256 withdrawalsCount,
            uint256 remainingCapacity
        )
    {
        return (
            totalBankBalance,
            totalDeposits,
            totalWithdrawals,
            BANK_CAP - totalBankBalance
        );
    }

    /*//////////////////////////////////////////////////////////////
                            PRIVATE FUNCTIONS
    //////////////////////////////////////////////////////////////*/

    /**
     * @dev Safely transfers ETH to a recipient
     * @param to The recipient address
     * @param amount The amount to transfer
     */
    function _safeTransfer(address to, uint256 amount) private {
        (bool success, ) = payable(to).call{value: amount}("");
        if (!success) revert TransferFailed();
    }
}
