import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions/index.js';
import { NewMessage } from 'telegram/events/index.js';
import input from 'input';
import config from './config.js';
import { initDb, closeDb } from './db.js';
import * as db from './db.js';
import { makeHandler } from './forwarder.js';

async function main() {
  initDb(config.dbPath);

  const client = new TelegramClient(
    new StringSession(config.session),
    config.apiId,
    config.apiHash,
    {
      connectionRetries: 3,
    }
  );

  try {
    if (!config.session) {
      console.log('No session found, starting interactive login...');
      await client.start({
        phoneNumber: async () => {
          const phone = await input.text('Phone number: ');
          return phone;
        },
        password: async () => {
          const password = await input.password('Password (if 2FA enabled): ');
          return password;
        },
        phoneCode: async () => {
          const code = await input.text('Login code: ');
          return code;
        },
        onError: (err) => {
          console.error('Login error:', err);
        },
      });

      const sessionString = client.session.save();
      console.log('\nSession string (add this to .env as SESSION=):');
      console.log(sessionString);
      console.log('\nAfter adding the session, restart the bot.');
      process.exit(0);
    } else {
      await client.connect();
    }

    console.log('Connected to Telegram');
    console.log(`Listening on channel: ${config.sourceChannel}`);
    console.log(`Forwarding to channel: ${config.destChannel}`);
    if (config.keywords.length > 0) {
      console.log(`Keywords filter: ${config.keywords.join(', ')}`);
    }
    console.log(`Forward images: ${config.forwardImages}`);

    const handler = makeHandler(client, config, db);
    client.addEventHandler(handler, new NewMessage({ chats: [config.sourceChannel] }));

    console.log('Bot is running. Press Ctrl+C to stop.');
    await new Promise(() => {});
  } catch (error) {
    console.error('Fatal error:', error);
    process.exit(1);
  } finally {
    closeDb();
    await client.disconnect();
  }
}

main();