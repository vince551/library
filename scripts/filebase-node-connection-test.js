import { deleteFilebaseObjects, getFilebaseObject, isFilebaseConfigured, putFilebaseObject } from "../server/src/services/filebase-storage.js";

if (!isFilebaseConfigured()) throw new Error("Filebase environment is not configured.");
const key = `healthchecks/amg-library-node-${Date.now()}.txt`;
const expected = "AMG Library Node.js SigV4 round-trip check.";
let uploaded = false;
try {
  await putFilebaseObject(key, Buffer.from(expected), "text/plain");
  uploaded = true;
  const response = await getFilebaseObject(key);
  const actual = await response.text();
  if (actual !== expected) throw new Error("Node Filebase client returned different content.");
  console.log("Node Filebase client passed authenticated upload and download verification.");
} finally {
  if (uploaded) {
    await deleteFilebaseObjects([key]);
    console.log("Temporary Node Filebase health-check object removed.");
  }
}
