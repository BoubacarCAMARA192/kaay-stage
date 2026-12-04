import "dotenv/config";
import { syncAllSources } from "../src/server/aggregation/sync";

async function main() {
  const results = await syncAllSources();
  console.log(JSON.stringify(results, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
