import mongoose from 'mongoose';

const gatewayConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'default',
    },
    passcodeHash: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

const GatewayConfig = mongoose.model('GatewayConfig', gatewayConfigSchema);

export default GatewayConfig;
