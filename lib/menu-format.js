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

module.exports = { formatFramedMenu, mediaCandidates, sendMenuText: require('./menu-format-core').sendMenuText, sendAudioWithFallback: require('./menu-format-core').sendAudioWithFallback, sendMenuWithSong: require('./menu-format-core').sendMenuWithSong, splitTextByUtf8Bytes: require('./menu-format-core').splitTextByUtf8Bytes, sendFramedMenu: require('./menu-format-core').sendFramedMenu };
