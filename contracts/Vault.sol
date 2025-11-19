// SPDX-License-Identifier: MIT
// Compatible with OpenZeppelin Contracts ^5.5.0
pragma solidity ^0.8.27;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {SignatureChecker} from "@openzeppelin/contracts/utils/cryptography/SignatureChecker.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

import {IVault} from "./IVault.sol";

contract Vault is IVault, Pausable, AccessControl, ReentrancyGuard {
    using SafeERC20 for IERC20;

    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    bytes32 public constant WITHDRAWER_ROLE = keccak256("WITHDRAWER_ROLE");

    address public immutable settlementContract;

    address[] public signers;

    uint32 public numberOfSigners;

    mapping(bytes => mapping(bytes => bool)) public usedSignatures;

    constructor(
        address defaultAdmin,
        address pauser,
        address withdrawer,
        address _settlementContract,
        address[] memory _signers
    ) {
        _grantRole(DEFAULT_ADMIN_ROLE, defaultAdmin);
        _grantRole(PAUSER_ROLE, pauser);
        _grantRole(WITHDRAWER_ROLE, withdrawer);

        settlementContract = _settlementContract;

        numberOfSigners = uint32(_signers.length);
        signers = _signers;
    }

    // the empty receive function to accept Native deposits
    receive() external payable whenNotPaused {}

    function pause() public onlyRole(PAUSER_ROLE) {
        _pause();
    }

    function unpause() public onlyRole(PAUSER_ROLE) {
        _unpause();
    }

    function exchange(
        bytes calldata orderUid,
        IERC20 tokenIn,
        uint256 amountIn,
        IERC20 tokenOut,
        uint256 amountOut,
        uint32 validTo,
        uint256 nonce,
        bytes[] calldata signatures
    ) external payable onlySettlement whenNotPaused nonReentrant {
        // validate the signatures
        _validateSignatures(orderUid, tokenIn, amountIn, tokenOut, amountOut, validTo, nonce, signatures);

        // transfer tokenIn from msg.sender (the settlement contract) to this contract
        _transferFromHelper(tokenIn, msg.sender, amountIn);

        // transfer tokenOut from this contract to msg.sender (the settlement contract)
        _transferHelper(tokenOut, msg.sender, amountOut);

        // emit the Exchange event
        emit Exchange(orderUid, tokenIn, amountIn, tokenOut, amountOut, validTo, nonce);
    }

    function withdrawToken(IERC20 token, uint256 amount) external onlyRole(WITHDRAWER_ROLE) {
        _transferHelper(token, msg.sender, amount);

        emit WithdrawToken(token, amount);
    }

    function _transferFromHelper(IERC20 token, address from, uint256 amount) internal {
        if (address(token) == address(0)) {
            // Native token transfer
            require(msg.value == amount, "Not enough native token");
        } else {
            // ERC20 token transfer
            token.safeTransferFrom(from, address(this), amount);
        }
    }

    function _transferHelper(IERC20 token, address to, uint256 amount) internal {
        if (address(token) == address(0)) {
            // Native token transfer
            (bool success,) = payable(to).call{value: amount}("");
            require(success, "Native token transfer failed");
        } else {
            // ERC20 token transfer
            token.safeTransfer(to, amount);
        }
    }

    function _validateSignatures(
        bytes calldata orderUid,
        IERC20 tokenIn,
        uint256 amountIn,
        IERC20 tokenOut,
        uint256 amountOut,
        uint32 validTo,
        uint256 nonce,
        bytes[] memory signatures
    ) internal {
        // the number of signatures must be equal to the number of signers
        if (uint32(signatures.length) != numberOfSigners) revert InvalidNumberOfSignatures();

        // the signature must be valid for the current time
        if (validTo < block.timestamp) revert SignatureExpired();

        // create the message hash
        bytes32 message = keccak256(
            abi.encode(
                orderUid,
                tokenIn,
                amountIn,
                tokenOut,
                amountOut,
                validTo,
                block.chainid, // enforce on current chainId to avoid replay attacks across chains
                nonce,
                address(this),
                msg.sender
            )
        );

        // verify the signature against the corresponding signer
        // we force the order of signatures to be the same as the order of signers
        for (uint32 i = 0; i < numberOfSigners; i++) {
            // the signature must not be used before
            if (usedSignatures[orderUid][signatures[i]]) revert SignatureIsUsed();

            // mark the signature as used
            usedSignatures[orderUid][signatures[i]] = true;

            // validate the signature
            if (
                !SignatureChecker.isValidSignatureNow(
                    signers[i], MessageHashUtils.toEthSignedMessageHash(message), signatures[i]
                )
            ) {
                revert InvalidSignature();
            }
        }
    }

    modifier onlySettlement() {
        require(msg.sender == settlementContract, "Vault: Caller is not the settlement contract");
        _;
    }
}
