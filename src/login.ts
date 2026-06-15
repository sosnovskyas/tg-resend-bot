import 'reflect-metadata';
import * as dotenv from 'dotenv';
import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions';
import * as input from 'input';

dotenv.config();

const apiId = parseInt(process.env.API_ID, 10);
const apiHash = process.env.API_HASH;

if (!apiId || !apiHash) {
  console.error('API_ID and API_HASH are required in .env');
  process.exit(1);
}

const client = new TelegramClient(new StringSession(''), apiId, apiHash, {
  connectionRetries: 3,
});

(async () => {
  await client.start({
    phoneNumber: async () => (input as any).text('Phone number (+7...): '),
    password: async () => (input as any).password('2FA password: '),
    phoneCode: async () => (input as any).text('Code from Telegram: '),
    onError: (err: Error) => console.error(err),
  });

  console.log('\nAdd this to your .env as SESSION=');
  console.log(client.session.save());
  await client.disconnect();
  process.exit(0);
})();
