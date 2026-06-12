import { shouldForward } from './filters.js';

export function makeHandler(client, config, db) {
  return async (event) => {
    const message = event.message;
    const msgId = message.id;

    if (db.isForwarded(msgId)) {
      console.log(`[skipped] Message ${msgId} already forwarded`);
      return;
    }

    if (!shouldForward(message, config)) {
      console.log(`[skipped] Message ${msgId} does not match filters`);
      return;
    }

    try {
      await client.forwardMessages(config.destChannel, {
        messages: [msgId],
        fromPeer: config.sourceChannel,
      });
      console.log(`[forwarded] Message ${msgId}`);
    } catch (error) {
      console.log(`[forward failed] ${error.message}, attempting re-send...`);

      try {
        if (message.photo) {
          await client.sendFile(config.destChannel, {
            file: message.photo,
            caption: message.caption || '',
          });
          console.log(`[re-sent] Message ${msgId} as photo`);
        } else if (message.video) {
          await client.sendFile(config.destChannel, {
            file: message.video,
            caption: message.caption || '',
          });
          console.log(`[re-sent] Message ${msgId} as video`);
        } else if (message.document) {
          await client.sendFile(config.destChannel, {
            file: message.document,
            caption: message.caption || '',
          });
          console.log(`[re-sent] Message ${msgId} as document`);
        } else if (message.text) {
          await client.sendMessage(config.destChannel, { message: message.text });
          console.log(`[re-sent] Message ${msgId} as text`);
        }
      } catch (resendError) {
        console.error(`[error] Failed to re-send message ${msgId}: ${resendError.message}`);
        return;
      }
    }

    db.markForwarded(msgId);
  };
}