const { downloadContentFromMessage } = require('@whiskeysockets/baileys');

const MAX_STATUS_BYTES = 25 * 1024 * 1024;

function getMessageContent(msg) {
    let content = msg?.message;
    while (content?.ephemeralMessage?.message || content?.viewOnceMessage?.message || content?.viewOnceMessageV2?.message) {
        content = content.ephemeralMessage?.message || content.viewOnceMessage?.message || content.viewOnceMessageV2?.message;
    }
    return content;
}

function getOwnJid(sock) {
    const jid = sock?.user?.id;
    if (!jid) return null;
    const [number, server] = jid.split('@');
    return `${number.split(':')[0]}@${server}`;
}

async function handleStatusUpdate(sock, msg, botData, userId, downloadMedia = downloadContentFromMessage) {
    try {
        const settings = botData?.statusSettings?.[userId];
        if (!settings || !settings.autoStatus || !msg?.key || msg.key.remoteJid !== 'status@broadcast') return false;

        const from = msg.key.participant || msg.key.remoteJid;

        if (settings.autoSeen) await sock.readMessages([msg.key]);

        if (settings.autoLike) {
            const emojis = ['❤️', '👍', '🔥', '👏', '😮', '😂', '🙌', '✨', '⭐', '✅'];
            const emoji = emojis[Math.floor(Math.random() * emojis.length)];
            await sock.sendMessage('status@broadcast', { react: { text: emoji, key: msg.key } }, { statusJidList: [from] });
        }

        if (settings.autoDownload) {
            const content = getMessageContent(msg);
            const mediaType = content?.imageMessage ? 'image' : content?.videoMessage ? 'video' : null;
            const media = mediaType ? content[`${mediaType}Message`] : null;
            const ownJid = getOwnJid(sock);
            if (media && ownJid && (media.directPath || media.url)) {
                const stream = await downloadMedia(media, mediaType);
                const chunks = [];
                let size = 0;
                for await (const chunk of stream) {
                    size += chunk.length;
                    if (size > MAX_STATUS_BYTES) throw new Error('Status media exceeds the 25 MB download limit');
                    chunks.push(chunk);
                }
                if (size) {
                    const buffer = Buffer.concat(chunks, size);
                    const sender = from.split('@')[0];
                    const payload = mediaType === 'image'
                        ? { image: buffer, mimetype: media.mimetype || 'image/jpeg', caption: `📥 Saved WhatsApp status from +${sender}` }
                        : { video: buffer, mimetype: media.mimetype || 'video/mp4', caption: `📥 Saved WhatsApp status from +${sender}` };
                    await sock.sendMessage(ownJid, payload);
                }
            }
        }

        return true;
    } catch (error) {
        console.error('Error in handleStatusUpdate:', error);
        return false;
    }
}

module.exports = { handleStatusUpdate };
