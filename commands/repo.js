const settings = require('../settings');

const REPOSITORY_URL = 'https://github.com/itachi-uchia34/Bali-gil-md';

module.exports = async function repoCommand(sock, chatId, msg) {
    const text = `┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓\n┃  🩸 *BALI GIL MD — REPOSITORY*  🩸  ┃\n┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┫\n┃  🔗 *GitHub:* ${REPOSITORY_URL}\n┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┫\n┃  📱 *Use .menu* for commands\n┃  ⚙️ *Version:* ${settings.version || '3.0.0'}\n┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛\n\nPOWERED BY ITACHI-UCHIHA ©`;
    return sock.sendMessage(chatId, { text }, { quoted: msg });
};
