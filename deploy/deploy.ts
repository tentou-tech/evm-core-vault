// we import what we need from the #rocketh alias, see below for setup
import { deployScript, artifacts } from "#rocketh";

export default deployScript(
  async ({ deploy, namedAccounts }) => {
    const { deployer } = namedAccounts;

    const defaultAdmin = deployer;
    const pauser = deployer;
    const withdrawer = "0x46d24c17d765e3a5f4828c87fa7b11e3f732dceb";
    const settlementContract = "0xDc746A7FF2DaAf182DA82560318F6c1b36d067b1";
    const signers = ["0x46d24c17d765e3a5f4828c87fa7b11e3f732dceb"];

    await deploy("Vault", {
      account: deployer,
      artifact: artifacts.Vault,
      args: [defaultAdmin, pauser, withdrawer, settlementContract, signers],
    });
  },

  { tags: ["Vault"] }
);
