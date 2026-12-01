const fs = require('fs');
const path = require('path');
const { getMenuCredits } = require('./menu-credits');
const { toStylish } = require('./menu-text');

function formatFramedMenu({ title, subtitle = 'AKATSUKI SHROUD COMMAND SCROLL', sections = [], footer = [...getMenuCredits(), '✦ POWERED BY ITACHI-UCHIHA © ✦'] }) {
    const lines = [
        '╔══════════════════════════════════════╗',
        `║  🩸 ${toStylish(title)}  🩸  ║`,
        '╠══════════════════════════════════════╣',
        `║  ✨ ${subtitle}`,
        '╚══════════════════════════════════════╝',
        ''
    ];
    for (const section of sections) {
        const commands = Array.isArray(section.commands) ? section.commands : [];
        lines.push(`╭─『 ${toStylish(section.title)} 』`);
        for (let i = 0; i < commands.length; i += 2) {
            lines.push(`│  ◈ ${commands[i]}${commands[i + 1] ? `   ◈ ${commands[i + 1]}` : ''}`);
        }
        lines.push('╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '');
    }
    lines.push('╔══════════════════════════════════════╗');
    const footerLines = Array.isArray(footer) ? footer : [footer];
    for (const line of footerLines) lines.push(`║  🔹 ${line}`);
    lines.push('╚══════════════════════════════════════╝');
    return lines.join('\n');
}

function mediaCandidates(primary, fallbacks = []) {
    return [...new Set([primary, ...(Array.isArray(fallbacks) ? fallbacks : [])].filter(Boolean))];
}

function splitTextByUtf8Bytes(text, maxBytes = 3500) {
    const source = String(text ?? '');
    if (!source) return [];
    const limit = Number.isSafeInteger(maxBytes) && maxBytes >= 4 ? maxBytes : 3500;
    const chunks = [];
    let chunk = '';
    let bytes = 0;

    for (const character of source) {
        const charBytes = Buffer.byteLength(character, 'utf8');
        if (chunk && bytes + charBytes > limit) {
            chunks.push(chunk);
            chunk = '';
            bytes = 0;
        }
        chunk += character;
        bytes += charBytes;
    }
    if (chunk) chunks.push(chunk);
    return chunks;
}

async function sendMenuText(sock, chatId, msg, text) {
    const chunks = splitTextByUtf8Bytes(text);
    let chunksSent = 0;
    for (const chunk of chunks) {
        try {
            await sock.sendMessage(chatId, { text: chunk }, { quoted: msg });
            chunksSent++;
        } catch (firstError) {
            try {
                await sock.sendMessage(chatId, { text: chunk }, { quoted: msg });
                chunksSent++;
            } catch (_) {
                return { menu: 'failed', chunksSent, chunksTotal: chunks.length };
            }
        }
    }
    return { menu: chunks.length ? 'sent' : 'failed', chunksSent, chunksTotal: chunks.length };
}

async function sendFramedMenu(sock, chatId, msg, text, imageUrl, imageFallbacks = []) {
    for (const candidate of mediaCandidates(imageUrl, imageFallbacks)) {
        try {
            await sock.sendMessage(chatId, { image: { url: candidate }, caption: text }, { quoted: msg });
            return { mode: 'image-caption', imageUrl: candidate };
        } catch (_) {}
    }
    await sock.sendMessage(chatId, { text }, { quoted: msg });
    return { mode: 'text-fallback' };
}

async function sendAudioWithFallback(sock, chatId, msg, songUrl, songFallbacks = [], fileName = 'bali-gil-md-menu.mp3') {
    const candidates = mediaCandidates(songUrl, songFallbacks);
    if (!candidates.length) return { song: 'not-configured' };

    for (const candidate of candidates) {
        try {
            if (typeof candidate === 'string' && (candidate.startsWith('/') || candidate.startsWith('./'))) {
                const localPath = path.resolve(candidate);
                if (!fs.existsSync(localPath)) throw new Error(`Audio file not found: ${localPath}`);
                await sock.sendMessage(chatId, { audio: fs.readFileSync(localPath), mimetype: 'audio/mpeg', fileName, ptt: false }, { quoted: msg });
                return { song: 'sent', songUrl: candidate, delivery: 'local-buffer' };
            }

            try {
                await sock.sendMessage(chatId, { audio: { url: candidate }, mimetype: 'audio/mpeg', fileName, ptt: false }, { quoted: msg });
                return { song: 'sent', songUrl: candidate, delivery: 'url' };
            } catch (_) {
                const controller = new AbortController();
                const timeout = setTimeout(() => controller.abort(), 30000);
                try {
                    const response = await fetch(candidate, { signal: controller.signal });
                    if (!response.ok) throw new Error(`HTTP ${response.status}`);
                    await sock.sendMessage(chatId, { audio: Buffer.from(await response.arrayBuffer()), mimetype: 'audio/mpeg', fileName, ptt: false }, { quoted: msg });
                    return { song: 'sent', songUrl: candidate, delivery: 'buffer' };
                } finally {
                    clearTimeout(timeout);
                }
            }
        } catch (_) {}
    }
    return { song: 'failed' };
}

async function sendMenuWithSong(sock, chatId, msg, text, imageUrl, songUrl, imageFallbacks = [], songFallbacks = []) {
    const { menu: menuStatus } = await sendMenuText(sock, chatId, msg, text);

    let imageResult = { mode: 'text-only' };
    for (const candidate of mediaCandidates(imageUrl, imageFallbacks)) {
        try {
            await sock.sendMessage(chatId, { image: { url: candidate } }, { quoted: msg });
            imageResult = { mode: 'image', imageUrl: candidate };
            break;
        } catch (_) {
            try {
                const controller = new AbortController();
                const timeout = setTimeout(() => controller.abort(), 15000);
                try {
                    const response = await fetch(candidate, { signal: controller.signal });
                    if (!response.ok) throw new Error(`HTTP ${response.status}`);
                    const contentType = response.headers?.get('content-type') || '';
                    if (!contentType.toLowerCase().startsWith('image/')) throw new Error('Unexpected image content type');
                    const image = Buffer.from(await response.arrayBuffer());
                    if (!image.length || image.length > 8 * 1024 * 1024) throw new Error('Invalid image size');
                    await sock.sendMessage(chatId, { image, mimetype: contentType.split(';')[0] }, { quoted: msg });
                    imageResult = { mode: 'image-buffer', imageUrl: candidate };
                    break;
                } finally {
                    clearTimeout(timeout);
                }
            } catch (_) {}
        }
    }

    const songResult = await sendAudioWithFallback(sock, chatId, msg, songUrl, songFallbacks);
    return { ...imageResult, menu: menuStatus, ...songResult };
}

module.exports = {
    formatFramedMenu,
    sendFramedMenu,
    sendMenuText,
    sendMenuWithSong,
    sendAudioWithFallback,
    splitTextByUtf8Bytes,
    mediaCandidates
};
