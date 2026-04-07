const statusLabel = document.getElementById('status');
const dgBalanceLabel = document.getElementById('dg-balance');
const grokBalanceLabel = document.getElementById('grok-balance');

let config;
let mediaRecorder = null;
let socket = null;
let currentStream = null;
let transcriptBuffer = '';
let hasFinalized = false;
let forceFinalizeTimer = null;
let closeSocketTimer = null;

async function init() {
  config = await window.api.getConfig();
  statusLabel.innerText = `Press [${config.HOTKEY}] to Start Recording`;

  dgBalanceLabel.innerText = 'Deepgram: Connected';
  grokBalanceLabel.innerText = 'Grok: Enabled';
}

window.api.onHotkeyDown(() => {
  if (!mediaRecorder || mediaRecorder.state === 'inactive') {
    startRecording();
  }
});

window.api.onHotkeyUp(() => {
  stopRecording();
});

async function startRecording() {
  try {
    resetSession();
    statusLabel.innerText = 'Listening...';

    currentStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(currentStream);

    socket = new WebSocket(
      'wss://api.deepgram.com/v1/listen?model=nova-2&smart_format=true&interim_results=true&endpointing=300',
      ['token', config.DEEPGRAM_API_KEY]
    );

    socket.onopen = () => {
      mediaRecorder.addEventListener('dataavailable', (event) => {
        if (event.data.size > 0 && socket && socket.readyState === 1) {
          socket.send(event.data);
        }
      });

      mediaRecorder.start(250);
    };

    socket.onmessage = async (message) => {
      try {
        const received = JSON.parse(message.data);
        const transcript = received?.channel?.alternatives?.[0]?.transcript || '';

        if (transcript.trim()) {
          transcriptBuffer = `${transcriptBuffer} ${transcript}`.trim();
        }

        if (
          received?.is_final &&
          received?.speech_final &&
          transcriptBuffer.trim() &&
          !hasFinalized
        ) {
          await finalizeTranscript(transcriptBuffer.trim());
        }
      } catch (err) {
        console.error('Deepgram parse error:', err);
      }
    };

    socket.onerror = (err) => {
      console.error('Deepgram socket error:', err);
      statusLabel.innerText = 'Deepgram connection error';
    };

    socket.onclose = async () => {
      if (!hasFinalized) {
        await finalizeTranscript(transcriptBuffer.trim());
      }
    };
  } catch (err) {
    console.error(err);
    statusLabel.innerText = 'Mic Access Denied';
  }
}

function stopRecording() {
  statusLabel.innerText = 'Processing...';

  clearTimeout(forceFinalizeTimer);
  forceFinalizeTimer = setTimeout(async () => {
    if (!hasFinalized) {
      await finalizeTranscript(transcriptBuffer.trim());
    }
  }, 2000);

  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    try {
      mediaRecorder.stop();
    } catch (err) {
      console.error('MediaRecorder stop error:', err);
    }
  }

  if (currentStream) {
    currentStream.getTracks().forEach((track) => track.stop());
    currentStream = null;
  }

  if (socket) {
    try {
      if (socket.readyState === 1) {
        socket.send(JSON.stringify({ type: 'CloseStream' }));
      }
    } catch (err) {
      console.error('CloseStream send error:', err);
    }

    clearTimeout(closeSocketTimer);
    closeSocketTimer = setTimeout(() => {
      try {
        if (socket && socket.readyState < 2) {
          socket.close();
        }
      } catch (err) {
        console.error('Socket close error:', err);
      }
    }, 500);
  }
}

async function finalizeTranscript(text) {
  if (hasFinalized) return;
  hasFinalized = true;

  clearTimeout(forceFinalizeTimer);
  clearTimeout(closeSocketTimer);

  const finalText = (text || '').trim();

  if (!finalText) {
    statusLabel.innerText = 'No speech detected';
    cleanupSession();
    return;
  }

  try {
    const polishedText = await processWithGrok(finalText);
    await navigator.clipboard.writeText(polishedText);
    statusLabel.innerText = 'Text Copied to Clipboard!';
  } catch (err) {
    console.error('Finalization error:', err);
    statusLabel.innerText = 'Error processing text';
  }

  cleanupSession();
}

async function processWithGrok(text) {
  const response = await fetch('https://api.x.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.GROK_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'grok-beta',
      messages: [
        {
          role: 'system',
          content: 'You are a grammar fixer. Return ONLY the corrected sentence.'
        },
        {
          role: 'user',
          content: text
        }
      ]
    })
  });

  const data = await response.json();
  const polishedText = data?.choices?.[0]?.message?.content?.trim();

  if (!polishedText) {
    throw new Error('No corrected text returned from Grok');
  }

  return polishedText;
}

function resetSession() {
  transcriptBuffer = '';
  hasFinalized = false;
  clearTimeout(forceFinalizeTimer);
  clearTimeout(closeSocketTimer);
}

function cleanupSession() {
  mediaRecorder = null;
  socket = null;
}

init();