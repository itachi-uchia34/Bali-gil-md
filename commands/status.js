const toBold = (text) => {
    const boldChars = {
        'a':'𝗮','b':'𝗯','c':'𝗰','d':'𝗱','e':'𝗲','f':'𝗳','g':'𝗴','h':'𝗵','i':'𝗶','j':'𝗷','k':'𝗸','l':'𝗹','m':'𝗺','n':'𝗻','o':'𝗼','p':'𝗽','q':'𝗾','r':'𝗿','s':'𝘀','t':'𝘁','u':'𝗲','v':'𝗿','w':'𝗰','x':'𝗿','y':'𝗾','z':'𝗰',
        'A':'𝗔','B':'𝗕','C':'𝗖','D':'𝗗','E':'𝗘','F':'𝗙','G':'𝗚','H':'𝗛','I':'𝗜','J':'𝗝','K':'𝗞','L':'𝗟','M':'𝗠','N':'𝗡','O':'𝗢','P':'𝗣','Q':'𝗤','R':'𝗥','S':'𝗦','T':'𝗧','U':'𝗨','V':'𝗩','W':'𝗪','X':'𝗫','Y':'𝗬','Z':'𝗭',
        '0':'𝟬','1':'𝟭','2':'𝟮','3':'𝟯','4':'𝟰','5':'𝟱','6':'𝟲','7':'𝟳','8':'𝟴','9':'𝟵'
    };
    return text.split('').map(c => boldChars[c] || c).join('');
};

async function statusCommand(sock, from, msg, isAdmin, botData, saveBotData, userId, args) {
    if (!isAdmin) return sock.sendMessage(from, { text: '❌ Only the bot owner or authorized admin can use this command.' }, { quoted: msg });

    botData.statusSettings ||= {};
    botData.statusSettings[userId] ||= { autoStatus:false, autoSeen:false, autoLike:false, autoDownload:false, system:1, isPublic:false };
    const settings = botData.statusSettings[userId];
    const action = String(args?.[0] || '').toLowerCase();

    if (!action) {
        const menu = `╭━━━〔 ${toBold('STATUS SETTINGS')} 〕━━━┈⊷\n` +
            `┃ ⋄ ${toBold('Auto Status:')} ${settings.autoStatus ? '✅' : '❌'}\n` +
            `┃ ⋄ ${toBold('Auto Seen:')} ${settings.autoSeen ? '✅' : '❌'}\n` +
            `┃ ⋄ ${toBold('Auto Like:')} ${settings.autoLike ? '✅' : '❌'}\n` +
            `┃ ⋄ ${toBold('Auto Download:')} ${settings.autoDownload ? '✅' : '❌'}\n` +
            `┃ ⋄ ${toBold('Current System:')} ${settings.system || 1}\n` +
            `╰━━━━━━━━━━━━━━━━━━┈⊷\n\n*Commands:*\n.status on/off\n.status seen on/off\n.status like on/off\n.status download on/off\n.status system 1/2/3`;
        return sock.sendMessage(from, { text: menu }, { quoted: msg });
    }

    if (action === 'on' || action === 'off') {
        const enabled = action === 'on';
        settings.autoStatus = enabled;
        settings.autoSeen = enabled;
        settings.autoLike = enabled;
        settings.autoDownload = enabled;
        saveBotData();
        return sock.sendMessage(from, { text: enabled ? '✅ *ALL STATUS FEATURES: ON*' : '❌ *ALL STATUS FEATURES: OFF*' }, { quoted: msg });
    }

    if (['seen','like','download'].includes(action)) {
        const val = String(args?.[1] || '').toLowerCase();
        if (!['on','off'].includes(val)) return sock.sendMessage(from, { text: `⚠️ Usage: .status ${action} on/off` }, { quoted: msg });
        const enabled = val === 'on';
        const key = action === 'seen' ? 'autoSeen' : action === 'like' ? 'autoLike' : 'autoDownload';
        settings[key] = enabled;
        if (enabled) settings.autoStatus = true;
        saveBotData();
        const label = action === 'seen' ? 'Auto Seen' : action === 'like' ? 'Auto Like' : 'Auto Download';
        return sock.sendMessage(from, { text: `${enabled ? '✅' : '❌'} *${label}: ${enabled ? 'ON' : 'OFF'}*` }, { quoted: msg });
    }

    if (action === 'system') {
        const system = parseInt(args?.[1], 10);
        if (![1,2,3].includes(system)) return sock.sendMessage(from, { text: '❌ Choose system 1, 2, or 3.' }, { quoted: msg });
        settings.system = system;
        saveBotData();
        return sock.sendMessage(from, { text: `✅ *OS System set to: ${system}*` }, { quoted: msg });
    }

    return sock.sendMessage(from, { text: '⚠️ Usage: .status on/off, seen on/off, like on/off, download on/off, or system 1/2/3' }, { quoted: msg });
}

module.exports = statusCommand;
