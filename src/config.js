import dotenv from 'dotenv';

dotenv.config();

const config = {
  apiId: parseInt(process.env.API_ID, 10),
  apiHash: process.env.API_HASH,
  session: process.env.SESSION || '',
  sourceChannel: process.env.SOURCE_CHANNEL,
  destChannel: process.env.DEST_CHANNEL,
  keywords: process.env.KEYWORDS
    ? process.env.KEYWORDS.split(',').map(k => k.trim().toLowerCase())
    : [],
  forwardImages: process.env.FORWARD_IMAGES !== 'false',
  dbPath: process.env.DB_PATH || '/app/data/forwarded.db',
};

if (!config.apiId || !config.apiHash) {
  throw new Error('API_ID and API_HASH are required');
}
if (!config.sourceChannel || !config.destChannel) {
  throw new Error('SOURCE_CHANNEL and DEST_CHANNEL are required');
}

export default config;
