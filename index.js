require('dotenv').config();
const { Client, GatewayIntentBits } = require('discord.js');
const fs = require('fs-extra');
const Canvas = require('@napi-rs/canvas');
const express = require('express');

const client = new Client({ intents: [
  GatewayIntentBits.Guilds,
  GatewayIntentBits.GuildMessages,
  GatewayIntentBits.MessageContent,
  GatewayIntentBits.GuildMembers
]});

const DATA_FILE = './xp_data.json';

// --- Express do 24/7 ---
const app = express();
app.get('/', (req, res) => res.send('Bot działa!'));
app.listen(3000, () => console.log('Serwer Express działa na porcie 3000'));

// --- Funkcje ---
function loadData() {
  if (fs.existsSync(DATA_FILE)) {
    return fs.readJsonSync(DATA_FILE);
  }
  return {};
}

function saveData(data) {
  fs.writeJsonSync(DATA_FILE, data, { spaces: 4 });
}

function getLevel(xp) {
  return Math.floor(xp / 10);
}

async function generateLevelImage(user, level) {
  const canvas = Canvas.createCanvas(400, 200);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1e1e1e';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const avatarURL = user.displayAvatarURL({ extension: 'png', size: 128 });
  const avatar = await Canvas.loadImage(avatarURL);
  ctx.drawImage(avatar, 50, 50, 100, 100);

  ctx.fillStyle = '#ffffff';
  ctx.font = '40px Sans';
  ctx.fillText(`Level ${level}`, 170, 120);

  return canvas.toBuffer('image/png');
}

// --- Eventy bota ---
client.on('ready', () => {
  console.log(`Zalogowano jako ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;

  const data = loadData();
  const userId = message.author.id;

  if (!data[userId]) data[userId] = { xp: 0, level: 0 };

  data[userId].xp += 1;
  const newLevel = getLevel(data[userId].xp);

  if (newLevel > data[userId].level) {
    data[userId].level = newLevel;

    const buffer = await generateLevelImage(message.author, newLevel);
    await message.channel.send({ content: `🎉 ${message.author} awansował na **level ${newLevel}**!`, files: [buffer] });
  }

  saveData(data);
});

// --- Uruchomienie bota ---
client.login(process.env.DISCORD_TOKEN);
