// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

interface IVault {
    // Errors
    error SignatureExpired();
    error SignatureIsUsed();
    error InvalidSignature();

    // Events
    event Deposit(address indexed user, address indexed token, uint256 amount);
    event Withdraw(address indexed user, address indexed token, uint256 amount);
    event Transfer(address indexed from, address indexed to, address indexed token, uint256 amount);

    // Main functions
    // function deposit(address token, uint256 amount) external;
    // function withdraw(address token, uint256 amount) external;
}
