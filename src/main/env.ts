import env from "common/env";
import { app } from "electron";

export default {
  ...env,
  setNodeEnv: () => {
    process.env[["NODE", "ENV"].join("_")] = env.envName(app);
  },
  isCanary: env.isCanary(app),
  channel: env.channel(app),
  appName: env.appName(app),
  development: env.development(app),
  production: env.production(app),
};
