const { use } = require("chai");

module.exports = async ({ getNamedAccounts, deployments }) => {
  const { deploy, execute } = deployments;
  const { deployer } = await getNamedAccounts();

  const defaultAdmin = deployer;
  const pauser = deployer;
  const settlementContract = "0xb0b00dd5b2c1ce733138808116e5b21d540f99f8";

  let tokenKeeper = await deploy("Vault", {
    admin: deployer,
    from: deployer,
    gasLimit: 4000000,
    args: [defaultAdmin, pauser, settlementContract],
    log: true,
  });
};

module.exports.tags = ["vault"];
