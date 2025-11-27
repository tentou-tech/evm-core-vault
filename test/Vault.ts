import { expect } from "chai";
import { sign } from "crypto";
import hre from "hardhat";
import { AbiCoder } from "ethers";

const { ethers, networkHelpers } = await hre.network.connect();

describe("Vault", function () {
  // setup the testing users

  let accounts: any = {};
  let contracts: any = {};

  beforeEach(async function () {
    [
      accounts.deployer,
      accounts.pauser,
      accounts.withdrawer,
      accounts.settlementContract,
      accounts.signer1,
      accounts.signer2,
      accounts.user1,
      accounts.user2,
    ] = await ethers.getSigners();
  });

  it("Deployment and check params", async function () {
    // deploy the Vault contract with args
    const Vault = await ethers.getContractFactory("Vault");
    contracts.vault = await Vault.connect(accounts.deployer).deploy(
      accounts.deployer.address,
      accounts.pauser.address,
      accounts.withdrawer.address,
      accounts.settlementContract.address,
      [accounts.signer1.address, accounts.signer2.address],
      { from: accounts.deployer.address }
    );
    await contracts.vault.waitForDeployment();

    // deploy 2 test tokens and mint some tokens to user1, user2 and the vault
    const TestToken = await ethers.getContractFactory("TestingErc20");
    contracts.tokenA = await TestToken.connect(accounts.deployer).deploy(
      "TokenA",
      "TKA",
      1000000
    );
    contracts.tokenB = await TestToken.connect(accounts.deployer).deploy(
      "TokenB",
      "TKB",
      1000000
    );
    await contracts.tokenA.waitForDeployment();
    await contracts.tokenB.waitForDeployment();

    // mint tokens to the settlementContract
    await contracts.tokenA
      .connect(accounts.deployer)
      .mint(accounts.settlementContract.address, 10000);
    await contracts.tokenB
      .connect(accounts.deployer)
      .mint(accounts.settlementContract.address, 10000);

    // mint tokens to users
    await contracts.tokenA
      .connect(accounts.deployer)
      .mint(accounts.user1.address, 10000);
    await contracts.tokenB
      .connect(accounts.deployer)
      .mint(accounts.user2.address, 10000);

    // mint tokens to the vault
    await contracts.tokenA
      .connect(accounts.deployer)
      .mint(contracts.vault.target, 50000);
    await contracts.tokenB
      .connect(accounts.deployer)
      .mint(contracts.vault.target, 50000);

    // check the initial params
    expect(
      await contracts.vault.hasRole(
        await contracts.vault.PAUSER_ROLE(),
        accounts.pauser.address
      )
    ).to.be.true;
    expect(
      await contracts.vault.hasRole(
        await contracts.vault.DEFAULT_ADMIN_ROLE(),
        accounts.deployer.address
      )
    ).to.be.true;
  });

  it("Cannot exchange when paused", async function () {
    // pause the contract
    await contracts.vault
      .connect(accounts.pauser)
      .pause({ from: accounts.pauser.address });

    // orderUid is a bytes32 unique identifier for the order
    const orderUid = ethers.ZeroHash;
    const tokenIn = contracts.tokenA.target;
    const amountIn = 100;
    const tokenOut = contracts.tokenB.target;
    const amountOut = 200;
    const validTo = Math.floor(Date.now() / 1000) + 60000; // valid for 60 seconds
    const nonce = 1;

    // create the message hash to be signed
    const abiCoder = AbiCoder.defaultAbiCoder();
    const encodedData = abiCoder.encode(
      [
        "bytes32",
        "address",
        "uint256",
        "address",
        "uint256",
        "uint256",
        "uint256", // chainId
        "uint256",
        "address",
        "address",
      ],
      [
        orderUid,
        tokenIn,
        amountIn,
        tokenOut,
        amountOut,
        validTo,
        (await ethers.provider.getNetwork()).chainId,
        nonce,
        contracts.vault.target,
        accounts.settlementContract.address,
      ]
    );
    const messageHash = ethers.keccak256(encodedData);

    // sign the message hash with signer1 and signer2
    const signature1 = await accounts.signer1.signMessage(
      ethers.getBytes(messageHash)
    );
    const signature2 = await accounts.signer2.signMessage(
      ethers.getBytes(messageHash)
    );
    const signatures = [signature1, signature2];

    // try to call a function that is when paused
    await expect(
      contracts.vault
        .connect(accounts.settlementContract)
        .exchange(
          orderUid,
          tokenIn,
          amountIn,
          tokenOut,
          amountOut,
          validTo,
          nonce,
          signatures
        )
    ).to.be.revertedWithCustomError(contracts.vault, "EnforcedPause");
  });

  it("Cannot exchange if signatures are invalid", async function () {
    // unpause the contract
    await contracts.vault
      .connect(accounts.pauser)
      .unpause({ from: accounts.pauser.address });

    // orderUid is a bytes unique identifier for the order
    const orderUid = ethers.ZeroHash;
    const tokenIn = contracts.tokenA.target;
    const amountIn = 100;
    const tokenOut = contracts.tokenB.target;
    const amountOut = 200;
    const validTo = Math.floor(Date.now() / 1000) + 60000; // valid for 60 seconds
    const nonce = 1;

    // create the message hash to be signed
    const abiCoder = AbiCoder.defaultAbiCoder();
    const encodedData = abiCoder.encode(
      [
        "bytes32",
        "address",
        "uint256",
        "address",
        "uint256",
        "uint256",
        "uint256", // chainId
        "uint256",
        "address",
        "address",
      ],
      [
        orderUid,
        tokenIn,
        amountIn,
        tokenOut,
        amountOut,
        validTo,
        (await ethers.provider.getNetwork()).chainId,
        nonce,
        contracts.vault.target,
        accounts.settlementContract.address,
      ]
    );
    const messageHash = ethers.keccak256(encodedData);

    // sign the message hash with signer1 and signer2
    const signature1 = await accounts.signer1.signMessage(
      ethers.getBytes(messageHash)
    );
    const signature2 = await accounts.signer2.signMessage(
      ethers.getBytes(messageHash)
    );
    const signatures = [signature1, signature2];

    // tamper one signature to make it invalid
    signatures[0] = signatures[0].slice(0, -2) + "00";

    // try to call exchange with invalid signatures
    await expect(
      contracts.vault
        .connect(accounts.settlementContract)
        .exchange(
          orderUid,
          tokenIn,
          amountIn,
          tokenOut,
          amountOut,
          validTo,
          nonce,
          signatures
        )
    ).to.be.revertedWithCustomError(contracts.vault, "InvalidSignature");
  });

  it("Cannot exchange if too few signatures", async function () {
    // orderUid is a bytes32 unique identifier for the order
    const orderUid = ethers.ZeroHash;
    const tokenIn = contracts.tokenA.target;
    const amountIn = 100;
    const tokenOut = contracts.tokenB.target;
    const amountOut = 200;
    const validTo = Math.floor(Date.now() / 1000) + 60000;
    const nonce = 1;

    // create the message hash to be signed
    const abiCoder = AbiCoder.defaultAbiCoder();
    const encodedData = abiCoder.encode(
      [
        "bytes32",
        "address",
        "uint256",
        "address",
        "uint256",
        "uint256",
        "uint256", // chainId
        "uint256",
        "address",
        "address",
      ],
      [
        orderUid,
        tokenIn,
        amountIn,
        tokenOut,
        amountOut,
        validTo,
        (await ethers.provider.getNetwork()).chainId,
        nonce,
        contracts.vault.target,
        accounts.settlementContract.address,
      ]
    );
    const messageHash = ethers.keccak256(encodedData);

    // sign the message hash with only signer1
    const signature1 = await accounts.signer1.signMessage(
      ethers.getBytes(messageHash)
    );
    const signatures = [signature1]; // only one signature

    // try to call exchange with too few signatures
    await expect(
      contracts.vault
        .connect(accounts.settlementContract)
        .exchange(
          orderUid,
          tokenIn,
          amountIn,
          tokenOut,
          amountOut,
          validTo,
          nonce,
          signatures
        )
    ).to.be.revertedWithCustomError(
      contracts.vault,
      "InvalidNumberOfSignatures"
    );
  });

  it("Cannot exchange if order is expired", async function () {
    // orderUid is a bytes32 unique identifier for the order
    const orderUid = ethers.ZeroHash;
    const tokenIn = contracts.tokenA.target;
    const amountIn = 100;
    const tokenOut = contracts.tokenB.target;
    const amountOut = 200;
    const validTo = Math.floor(Date.now() / 1000) - 10; // already expired
    const nonce = 1;

    // create the message hash to be signed
    const abiCoder = AbiCoder.defaultAbiCoder();
    const encodedData = abiCoder.encode(
      [
        "bytes32",
        "address",
        "uint256",
        "address",
        "uint256",
        "uint256",
        "uint256", // chainId
        "uint256",
        "address",
        "address",
      ],
      [
        orderUid,
        tokenIn,
        amountIn,
        tokenOut,
        amountOut,
        validTo,
        (await ethers.provider.getNetwork()).chainId,
        nonce,
        contracts.vault.target,
        accounts.settlementContract.address,
      ]
    );
    const messageHash = ethers.keccak256(encodedData);
    // sign the message hash with signer1 and signer2
    const signature1 = await accounts.signer1.signMessage(
      ethers.getBytes(messageHash)
    );
    const signature2 = await accounts.signer2.signMessage(
      ethers.getBytes(messageHash)
    );
    const signatures = [signature1, signature2];

    // try to call exchange with expired order
    await expect(
      contracts.vault
        .connect(accounts.settlementContract)
        .exchange(
          orderUid,
          tokenIn,
          amountIn,
          tokenOut,
          amountOut,
          validTo,
          nonce,
          signatures
        )
    ).to.be.revertedWithCustomError(contracts.vault, "SignatureExpired");
  });

  it("Successful exchange", async function () {
    // orderUid is a bytes32 unique identifier for the order
    const orderUid = ethers.ZeroHash;
    const tokenIn = contracts.tokenA.target;
    const amountIn = 100n;
    const tokenOut = contracts.tokenB.target;
    const amountOut = 200n;
    const validTo = Math.floor(Date.now() / 1000) + 60000; // valid for 60 seconds
    const nonce = 1;

    // create the message hash to be signed
    const abiCoder = AbiCoder.defaultAbiCoder();
    const encodedData = abiCoder.encode(
      [
        "bytes32",
        "address",
        "uint256",
        "address",
        "uint256",
        "uint256",
        "uint256", // chainId
        "uint256",
        "address",
        "address",
      ],
      [
        orderUid,
        tokenIn,
        amountIn,
        tokenOut,
        amountOut,
        validTo,
        (await ethers.provider.getNetwork()).chainId,
        nonce,
        contracts.vault.target,
        accounts.settlementContract.address,
      ]
    );
    const messageHash = ethers.keccak256(encodedData);

    // const ethMessageData = ethers.solidityPacked(
    //   ["string", "bytes"],
    //   ["\x19Ethereum Signed Message:\n32", messageHash]
    // );

    // console.log("Message Hash:", ethers.keccak256(ethMessageData));

    // sign the message hash with signer1 and signer2
    const signatures = [
      await accounts.signer1.signMessage(ethers.getBytes(messageHash)),
      await accounts.signer2.signMessage(ethers.getBytes(messageHash)),
    ];

    // check initial balances
    const settlementContractTokenABalanceBefore =
      await contracts.tokenA.balanceOf(accounts.settlementContract.address);
    const vaultTokenABalanceBefore = await contracts.tokenA.balanceOf(
      contracts.vault.target
    );
    const vaultTokenBBalanceBefore = await contracts.tokenB.balanceOf(
      contracts.vault.target
    );
    // The settlement contract must approve the vault to spend tokenIn
    await contracts.tokenA
      .connect(accounts.settlementContract)
      .approve(contracts.vault.target, amountIn * 10n);

    // call exchange
    await contracts.vault
      .connect(accounts.settlementContract)
      .exchange(
        orderUid,
        tokenIn,
        amountIn,
        tokenOut,
        amountOut,
        validTo,
        nonce,
        signatures
      );

    // check final balances
    const settlementContractTokenABalanceAfter =
      await contracts.tokenA.balanceOf(accounts.settlementContract.address);
    const vaultTokenABalanceAfter = await contracts.tokenA.balanceOf(
      contracts.vault.target
    );
    const vaultTokenBBalanceAfter = await contracts.tokenB.balanceOf(
      contracts.vault.target
    );

    expect(settlementContractTokenABalanceAfter).to.equal(
      settlementContractTokenABalanceBefore - amountIn
    );
    expect(vaultTokenABalanceAfter).to.equal(
      vaultTokenABalanceBefore + amountIn
    );
    expect(vaultTokenBBalanceAfter).to.equal(
      vaultTokenBBalanceBefore - amountOut
    );
  });

  it("Cannot reuse a signature", async function () {
    // orderUid is a bytes32 unique identifier for the order
    const orderUid = ethers.ZeroHash;
    const tokenIn = contracts.tokenA.target;
    const amountIn = 100;
    const tokenOut = contracts.tokenB.target;
    const amountOut = 200;
    const validTo = Math.floor(Date.now() / 1000) + 60000; // valid for 60 seconds
    const nonce = 1;

    // create the message hash to be signed
    const abiCoder = AbiCoder.defaultAbiCoder();
    const encodedData = abiCoder.encode(
      [
        "bytes32",
        "address",
        "uint256",
        "address",
        "uint256",
        "uint256",
        "uint256", // chainId
        "uint256",
        "address",
        "address",
      ],
      [
        orderUid,
        tokenIn,
        amountIn,
        tokenOut,
        amountOut,
        validTo,
        (await ethers.provider.getNetwork()).chainId,
        nonce,
        contracts.vault.target,
        accounts.settlementContract.address,
      ]
    );
    const messageHash = ethers.keccak256(encodedData);

    // sign the message hash with signer1 and signer2
    const signature1 = await accounts.signer1.signMessage(
      ethers.getBytes(messageHash)
    );
    const signature2 = await accounts.signer2.signMessage(
      ethers.getBytes(messageHash)
    );
    const signatures = [signature1, signature2];

    // try to call exchange again with the same nonce
    await expect(
      contracts.vault
        .connect(accounts.settlementContract)
        .exchange(
          orderUid,
          tokenIn,
          amountIn,
          tokenOut,
          amountOut,
          validTo,
          nonce,
          signatures
        )
    ).to.be.revertedWithCustomError(contracts.vault, "SignatureIsUsed");
  });

  it("Cannot exchange if insufficient vault balance", async function () {
    // orderUid is a bytes32 unique identifier for the order
    const orderUid = ethers.ZeroHash;
    const tokenIn = contracts.tokenA.target;
    const amountIn = 100;
    const tokenOut = contracts.tokenB.target;
    const amountOut = 1000000; // more than vault balance
    const validTo = Math.floor(Date.now() / 1000) + 60000; // valid for 60 seconds
    const nonce = 2;

    // create the message hash to be signed
    const abiCoder = AbiCoder.defaultAbiCoder();
    const encodedData = abiCoder.encode(
      [
        "bytes32",
        "address",
        "uint256",
        "address",
        "uint256",
        "uint256",
        "uint256", // chainId
        "uint256",
        "address",
        "address",
      ],
      [
        orderUid,
        tokenIn,
        amountIn,
        tokenOut,
        amountOut,
        validTo,
        (await ethers.provider.getNetwork()).chainId,
        nonce,
        contracts.vault.target,
        accounts.settlementContract.address,
      ]
    );
    const messageHash = ethers.keccak256(encodedData);

    // sign the message hash with signer1 and signer2
    const signature1 = await accounts.signer1.signMessage(
      ethers.getBytes(messageHash)
    );
    const signature2 = await accounts.signer2.signMessage(
      ethers.getBytes(messageHash)
    );
    const signatures = [signature1, signature2];

    // try to call exchange with insufficient vault balance
    await expect(
      contracts.vault
        .connect(accounts.settlementContract)
        .exchange(
          orderUid,
          tokenIn,
          amountIn,
          tokenOut,
          amountOut,
          validTo,
          nonce,
          signatures
        )
    ).to.be.revertedWithCustomError(
      contracts.tokenA,
      "ERC20InsufficientBalance"
    );
  });

  it("Cannot exchange if insufficient native balance", async function () {
    // orderUid is a bytes32 unique identifier for the order
    const orderUid = "0x" + "01".repeat(32);
    const tokenIn = ethers.ZeroAddress; // native token
    const amountIn = 100;
    const tokenOut = contracts.tokenB.target;
    const amountOut = 200;
    const validTo = Math.floor(Date.now() / 1000) + 60000; // valid for 60 seconds
    const nonce = 3;
    // create the message hash to be signed
    const abiCoder = AbiCoder.defaultAbiCoder();
    const encodedData = abiCoder.encode(
      [
        "bytes32",
        "address",
        "uint256",
        "address",
        "uint256",
        "uint256",
        "uint256", // chainId
        "uint256",
        "address",
        "address",
      ],
      [
        orderUid,
        tokenIn,
        amountIn,
        tokenOut,
        amountOut,
        validTo,
        (await ethers.provider.getNetwork()).chainId,
        nonce,
        contracts.vault.target,
        accounts.settlementContract.address,
      ]
    );
    const messageHash = ethers.keccak256(encodedData);

    // sign the message hash with signer1 and signer2
    const signature1 = await accounts.signer1.signMessage(
      ethers.getBytes(messageHash)
    );
    const signature2 = await accounts.signer2.signMessage(
      ethers.getBytes(messageHash)
    );
    const signatures = [signature1, signature2];

    // try to call exchange with insufficient vault balance
    await expect(
      contracts.vault
        .connect(accounts.settlementContract)
        .exchange(
          orderUid,
          tokenIn,
          amountIn,
          tokenOut,
          amountOut,
          validTo,
          nonce,
          signatures
        )
    ).to.be.revertedWith("Not enough native token");
  });

  it("Cannot exchange if  not enough native balance in Vault", async function () {
    // orderUid is a bytes32 unique identifier for the order
    const orderUid = "0x" + "02".repeat(32);
    const tokenIn = contracts.tokenA.target;
    const amountIn = 100;
    const tokenOut = ethers.ZeroAddress; // native token
    const amountOut = 2000;
    const validTo = Math.floor(Date.now() / 1000) + 60000; // valid for 60 seconds
    const nonce = 4;

    // create the message hash to be signed
    const abiCoder = AbiCoder.defaultAbiCoder();
    const encodedData = abiCoder.encode(
      [
        "bytes32",
        "address",
        "uint256",
        "address",
        "uint256",
        "uint256",
        "uint256", // chainId
        "uint256",
        "address",
        "address",
      ],
      [
        orderUid,
        tokenIn,
        amountIn,
        tokenOut,
        amountOut,
        validTo,
        (await ethers.provider.getNetwork()).chainId,
        nonce,
        contracts.vault.target,
        accounts.settlementContract.address,
      ]
    );
    const messageHash = ethers.keccak256(encodedData);

    // sign the message hash with signer1 and signer2
    const signature1 = await accounts.signer1.signMessage(
      ethers.getBytes(messageHash)
    );
    const signature2 = await accounts.signer2.signMessage(
      ethers.getBytes(messageHash)
    );
    const signatures = [signature1, signature2];

    // try to call exchange with insufficient vault balance
    await expect(
      contracts.vault
        .connect(accounts.settlementContract)
        .exchange(
          orderUid,
          tokenIn,
          amountIn,
          tokenOut,
          amountOut,
          validTo,
          nonce,
          signatures
        )
    ).to.be.revertedWith("Native token transfer failed");
  });

  it("Cannot withdraw if not authorized", async function () {
    await expect(
      contracts.vault
        .connect(accounts.user1)
        .withdrawToken(ethers.ZeroAddress, 100)
    ).to.be.revertedWithCustomError(
      contracts.vault,
      "AccessControlUnauthorizedAccount"
    );
  });

  it("Cannot withdraw more than balance", async function () {
    await expect(
      contracts.vault
        .connect(accounts.withdrawer)
        .withdrawToken(contracts.tokenA.target, 1000000n)
    ).to.be.revertedWithCustomError(
      contracts.tokenA,
      "ERC20InsufficientBalance"
    );
  });

  it("Successful withdrawal by authorized account", async function () {
    const tokenAWithdrawAmount = 1000n;
    const tokenBWithdrawAmount = 2000n;

    const vaultTokenABalanceBefore = await contracts.tokenA.balanceOf(
      contracts.vault.target
    );
    const vaultTokenBBalanceBefore = await contracts.tokenB.balanceOf(
      contracts.vault.target
    );
    const withdrawerTokenABalanceBefore = await contracts.tokenA.balanceOf(
      accounts.withdrawer.address
    );
    const withdrawerTokenBBalanceBefore = await contracts.tokenB.balanceOf(
      accounts.withdrawer.address
    );

    // withdraw token A
    await contracts.vault
      .connect(accounts.withdrawer)
      .withdrawToken(contracts.tokenA.target, tokenAWithdrawAmount);

    // withdraw token B
    await contracts.vault
      .connect(accounts.withdrawer)
      .withdrawToken(contracts.tokenB.target, tokenBWithdrawAmount);

    const vaultTokenABalanceAfter = await contracts.tokenA.balanceOf(
      contracts.vault.target
    );
    const vaultTokenBBalanceAfter = await contracts.tokenB.balanceOf(
      contracts.vault.target
    );
    const withdrawerTokenABalanceAfter = await contracts.tokenA.balanceOf(
      accounts.withdrawer.address
    );
    const withdrawerTokenBBalanceAfter = await contracts.tokenB.balanceOf(
      accounts.withdrawer.address
    );

    expect(vaultTokenABalanceAfter).to.equal(
      vaultTokenABalanceBefore - tokenAWithdrawAmount
    );
    expect(vaultTokenBBalanceAfter).to.equal(
      vaultTokenBBalanceBefore - tokenBWithdrawAmount
    );
    expect(withdrawerTokenABalanceAfter).to.equal(
      withdrawerTokenABalanceBefore + tokenAWithdrawAmount
    );
    expect(withdrawerTokenBBalanceAfter).to.equal(
      withdrawerTokenBBalanceBefore + tokenBWithdrawAmount
    );
  });

  it("Successful withdrawal of native token by authorized account", async function () {
    // send some native token to the vault first
    await accounts.deployer.sendTransaction({
      to: contracts.vault.target,
      value: 5000n,
    });

    const withdrawAmount = 3000n;

    const vaultNativeBalanceBefore = await ethers.provider.getBalance(
      contracts.vault.target
    );

    // withdraw native token
    await contracts.vault
      .connect(accounts.withdrawer)
      .withdrawToken(ethers.ZeroAddress, withdrawAmount);

    const vaultNativeBalanceAfter = await ethers.provider.getBalance(
      contracts.vault.target
    );

    expect(vaultNativeBalanceAfter).to.equal(
      vaultNativeBalanceBefore - withdrawAmount
    );
  });
});
