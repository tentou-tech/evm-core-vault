// SPDX-License-Identifier: MIT
// Compatible with OpenZeppelin Contracts ^5.5.0
pragma solidity ^0.8.27;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SignatureChecker} from "@openzeppelin/contracts/utils/cryptography/SignatureChecker.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

import {IVault} from "./IVault.sol";

contract Vault is IVault, Pausable, AccessControl {
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");

    address public immutable settlementContract;

    address public immutable solverAddress;

    mapping(bytes => mapping(bytes32 => bool)) public usedSignatures;

    constructor(address defaultAdmin, address pauser, address _settlementContract, address _solverAddress) {
        _grantRole(DEFAULT_ADMIN_ROLE, defaultAdmin);
        _grantRole(PAUSER_ROLE, pauser);

        settlementContract = _settlementContract;
        solverAddress = _solverAddress;
    }

    // the empty receive function to accept Native deposits
    receive() external payable whenNotPaused {}

    function pause() public onlyRole(PAUSER_ROLE) {
        _pause();
    }

    function unpause() public onlyRole(PAUSER_ROLE) {
        _unpause();
    }

    function _validateSignature(
        bytes calldata orderUid,
        IERC20 tokenIn,
        uint256 amountIn,
        IERC20 tokenOut,
        uint256 amountOut,
        uint32 validTo,
        uint256 nonce,
        bytes memory signature
    ) internal {
        if (validTo < block.timestamp) revert SignatureExpired();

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

        if (usedSignatures[orderUid][message]) revert SignatureIsUsed();

        if (
            !SignatureChecker.isValidSignatureNow(
                solverAddress, MessageHashUtils.toEthSignedMessageHash(message), signature
            )
        ) {
            revert InvalidSignature();
        }

        usedSignatures[orderUid][message] = true;
    }

    modifier onlySolver() {
        require(msg.sender == solverAddress, "Vault: Caller is not the solver");
        _;
    }

    modifier onlySettlement() {
        require(msg.sender == settlementContract, "Vault: Caller is not the settlement contract");
        _;
    }
}
