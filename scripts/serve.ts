// One process for a host that gives a single service: the API and the
// workflow worker together. Reads the same settings as the two scripts, from
// the host's environment. AWS credentials come from the environment too.
//
// Usage: pnpm start

import "./dev-api";
import { startWorker } from "./worker";

startWorker();
