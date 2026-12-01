const { downloadContentFromMessage } = require('@whiskeysockets/baileys');

const MEDIA_TYPES = [['imageMessage', 'image'], ['videoMessage', 'video'], ['audioMessage', 'audio']];
const WRAPPERS = ['ephemeralMessage', 'viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension'];

function unwrapMessage(message) {
    let current = message || {};
    for (let depth = 0; depth < 8; depth++) {
        const wrapper = WRAPPERS.find(name => current?.[name]?.message);
        if (!wrapper) break;
        current = current[wrapper].message;
    }
    return current || {};
}

function getContextInfo(message) {
    const content = unwrapMessage(message);

    function findContext(value) {
        if (!value || typeof value !== 'object') return null;
        if (value.contextInfo?.quotedMessage) return value.contextInfo;
        for (const key of WRAPPERS) {
            if (value[key]?.message) {
                const nested = findContext(value[key].message);
                if (nested) return nested;
            }
        }
        for (const [key, nested] of Object.entries(value)) {
            if (key === 'contextInfo' || !nested || typeof nested !== 'object') continue;
            const found = findContext(nested);
            if (found) return found;
        }
        return null;
    }

    return findContext(content);
}

function getQuotedMessage(msg) {
    const context = getContextInfo(msg?.message);
    return context?.quotedMessage ? unwrapMessage(context.quotedMessage) : null;
}

function findMediaMessage(message) {
    const content = unwrapMessage(message);
    const media = MEDIA_TYPES.find(([key]) => content?.[key]);
    return media ? { key: media[0], type: media[1], message: content[media[0]] } : null;
}

function createVvCommand(commandName = 'vv') {
    return async function viewOnceCommand(sock, from, msg, downloadMedia = downloadContentFromMessage) {
        try {
            await sock.sendMessage(from, { react: { text: '⏳', key: msg.key } });
        } catch (_) {}

        const quoted = getQuotedMessage(msg);
        if (!quoted) return sock.sendMessage(from, { text: `❌ Reply to a view-once image, video, or audio message with .${commandName}.` }, { quoted: msg });

        const media = findMediaMessage(quoted);
        if (!media) return sock.sendMessage(from, { text: `❌ The quoted message is not a supported view-once message for .${commandName}.` }, { quoted: msg });

        try {
            const stream = await downloadMedia(media.message, media.type);
            const chunks = [];
            let size = 0;
            for await (const chunk of stream) {
                size += chunk.length;
                if (size > 25 * 1024 * 1024) throw new Error('View-once media exceeds the 25 MB limit');
                chunks.push(chunk);
            }
            const buffer = Buffer.concat(chunks, size);
            if (!buffer.length) throw new Error('empty media response');

            const caption = `✅ View-Once ${media.type[0].toUpperCase() + media.type.slice(1)} Downloaded`;
            const payload = media.type === 'image'
                ? { image: buffer, mimetype: media.message.mimetype || 'image/jpeg', caption }
                : media.type === 'video'
                    ? { video: buffer, mimetype: media.message.mimetype || 'video/mp4', caption }
                    : { audio: buffer, mimetype: media.message.mimetype || 'audio/mp4', fileName: 'view-once-audio.mp4', ptt: false };

            await sock.sendMessage(from, payload, { quoted: msg });
            try { await sock.sendMessage(from, { react: { text: '✅', key: msg.key } }); } catch (_) {}
        } catch (error) {
            console.error(`[${commandName}] View-once media download failed:`, error.message);
            await sock.sendMessage(from, { text: `❌ Failed to download the view-once media with .${commandName}. It may have expired or WhatsApp may have removed its media key.` }, { quoted: msg });
        }
    };
}

const vvCommand = createVvCommand('vv');
module.exports = vvCommand;
module.exports.createVvCommand = createVvCommand;
module.exports._test = { unwrapMessage, getContextInfo, getQuotedMessage, findMediaMessage };
