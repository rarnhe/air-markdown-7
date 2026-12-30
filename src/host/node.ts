import { randomUUID } from "node:crypto";
import { createCoreApplication } from "../core/application.ts";
import { createNodeFilePort } from "../adapter/node-fs.ts";
import { serveNodeHttp } from "../adapter/node-http.ts";
import { resources } from "../adapter/node-resources.ts";
const assets = await resources();
const probe = process.argv[2] === "--probe";
const files = createNodeFilePort(probe);
serveNodeHttp(
  (host, token) =>
    createCoreApplication(host, token, assets, files, Date.now, randomUUID),
  probe,
);
