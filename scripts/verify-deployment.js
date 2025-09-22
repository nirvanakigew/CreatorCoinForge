
import { ethers } from "hardhat";
import fs from "fs";

async function main() {
  console.log("Verifying CreatorCoin deployment...");
  
  // Read deployment data
  const deploymentPath = "./deployments/baseSepolia.json";
  if (!fs.existsSync(deploymentPath)) {
    console.error("Deployment file not found!");
    process.exit(1);
  }
  
  const deployment = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
  console.log("Found deployment:", deployment);
  
  try {
    // Connect to the factory contract
    const CreatorCoinFactory = await ethers.getContractFactory("CreatorCoinFactory");
    const factory = CreatorCoinFactory.attach(deployment.creatorCoinFactory);
    
    console.log("\nFactory Contract Verification:");
    console.log("- Address:", deployment.creatorCoinFactory);
    
    // Check factory configuration
    const logicImplementation = await factory.logicImplementation();
    const protocolTreasury = await factory.protocolTreasury();
    const protocolFeeBps = await factory.protocolFeeBps();
    const totalCoins = await factory.getTotalCoins();
    
    console.log("- Logic Implementation:", logicImplementation);
    console.log("- Protocol Treasury:", protocolTreasury);
    console.log("- Protocol Fee BPS:", protocolFeeBps.toString());
    console.log("- Total Coins Deployed:", totalCoins.toString());
    
    // Get all deployed coins
    if (totalCoins > 0) {
      console.log("\nDeployed Creator Coins:");
      const allCoins = await factory.getAllCoins();
      for (let i = 0; i < allCoins.length; i++) {
        console.log(`  ${i + 1}. ${allCoins[i]}`);
      }
    } else {
      console.log("\nNo creator coins deployed yet.");
      console.log("You can deploy one through the web interface or by calling:");
      console.log("await factory.createCreatorCoin(name, symbol, mediaURI, creatorFeeBps, initialSupply)");
    }
    
    console.log("\n✅ Contracts are deployed and working correctly!");
    
  } catch (error) {
    console.error("❌ Verification failed:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
