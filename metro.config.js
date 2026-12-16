const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");
const fs = require("fs");

const projectRoot = __dirname;

const config = getDefaultConfig(projectRoot);

// The app and its shared libs live together in this repo (src/lib), so watch
// the whole project and keep node_modules resolution rooted at the project.
config.watchFolders = [projectRoot];
config.resolver.nodeModulesPaths = [path.resolve(projectRoot, "node_modules")];

// Alias resolution (all resolve inside this repo):
//   @/shared/*  -> <repo>/src/lib/*   (explicit shared-lib import)
//   @/lib/*     -> <repo>/src/lib/*
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const resolveWith = (candidate) => context.resolveRequest(context, candidate, platform);

  if (moduleName.startsWith("@/shared/")) {
    return resolveWith(path.join(projectRoot, "src", "lib", moduleName.slice("@/shared/".length)));
  }

  if (moduleName.startsWith("@/lib/")) {
    return resolveWith(path.join(projectRoot, "src", "lib", moduleName.slice("@/lib/".length)));
  }

  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
