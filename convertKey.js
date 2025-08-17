const dotenv = require("dotenv");
dotenv.config();
const fs = require("fs");
const key = fs.readFileSync("./firebaseKey.json", "utf8");
console.log(key);
const base64 = Buffer.from(key).toString('base64');
console.log(base64);


const decodedKey = Buffer.from(process.env.FB_SERVICE_KEY, "base64").toString(
  "utf8"
);

console.log(decodedKey);