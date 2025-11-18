import { expect } from "chai";
import hre from "hardhat";

const { ethers, networkHelpers } = await hre.network.connect();

describe("Vault", function () {
  // setup the testing users

  let accounts: any = {};
  let contracts: any = {};

  beforeEach(async function () {
    [
      accounts.deployer,
      accounts.pauser,
      accounts.settlementContract,
      accounts.solver,
    ] = await ethers.getSigners();
  });

  it("Deployment and check params", async function () {
    // deploy the Vault contract with args
    const Vault = await ethers.getContractFactory("Vault");
    contracts.vault = await Vault.connect(accounts.deployer).deploy(
      accounts.deployer.address,
      accounts.pauser.address,
      accounts.settlementContract.address,
      accounts.solver.address,
      { from: accounts.deployer.address }
    );
    await contracts.vault.waitForDeployment();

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
});
