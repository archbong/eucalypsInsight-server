import Flutterwave from "flutterwave-node-v3";
import { flwConfig } from "@shared/config/flutterwave.config";

const flw = new Flutterwave(flwConfig.publicKey, flwConfig.secretKey);

export default flw;