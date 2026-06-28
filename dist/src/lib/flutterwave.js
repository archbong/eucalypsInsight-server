"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const flutterwave_node_v3_1 = __importDefault(require("flutterwave-node-v3"));
const flutterwave_config_1 = require("@shared/config/flutterwave.config");
const flw = new flutterwave_node_v3_1.default(flutterwave_config_1.flwConfig.publicKey, flutterwave_config_1.flwConfig.secretKey);
exports.default = flw;
