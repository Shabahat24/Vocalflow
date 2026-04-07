require('dotenv').config();

module.exports = {
  DEEPGRAM_API_KEY: process.env.DEEPGRAM_API_KEY,
  GROK_API_KEY: process.env.GROK_API_KEY,
  HOTKEY: process.env.HOTKEY || 'Ctrl+Alt+Q'
};