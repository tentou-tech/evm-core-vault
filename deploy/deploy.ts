// we import what we need from the #rocketh alias, see below for setup
import { deployScript, artifacts } from "#rocketh";

export default deployScript(
  async ({ deploy, namedAccounts }) => {
    const { deployer } = namedAccounts;

    const defaultAdmin = deployer;
    const pauser = deployer;
    const settlementContract = deployer;
    const solverAddress = deployer;

    await deploy("Vault", {
      account: deployer,
      artifact: artifacts.Vault,
      args: [defaultAdmin, pauser, settlementContract, solverAddress],
    });
  },

  { tags: ["Vault"] }
);
