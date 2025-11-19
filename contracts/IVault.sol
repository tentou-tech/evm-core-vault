// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

interface IVault {
    // Errors
    error InvalidNumberOfSignatures();
    error SignatureExpired();
    error SignatureIsUsed();
    error InvalidSignature();

    // Events
    event Exchange(
        bytes indexed orderUid,
        IERC20 indexed tokenIn,
        uint256 amountIn,
        IERC20 indexed tokenOut,
        uint256 amountOut,
        uint32 validTo,
        uint256 nonce
    );
    event WithdrawToken(IERC20 indexed token, uint256 amount);

    // Main functions
    function exchange(
        bytes calldata orderUid,
        IERC20 tokenIn,
        uint256 amountIn,
        IERC20 tokenOut,
        uint256 amountOut,
        uint32 validTo,
        uint256 nonce,
        bytes[] calldata signatures
    ) external payable;

    function withdrawToken(IERC20 token, uint256 amount) external;
}
