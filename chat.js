// 🔥 Firebase Config (replace with yours)
const firebaseConfig = {
  apiKey: "AIzaSyDhCHxfVCqX_AGOyjy2O3CRodNdh87fFBc",
  authDomain: "chat-room-by-aces.firebaseapp.com",
  projectId: "chat-room-by-aces",
  storageBucket: "chat-room-by-aces.firebasestorage.app",
  messagingSenderId: "779276494023",
  appId: "1:779276494023:web:bcbb7d4bab3668991b8ae2"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

const messageInput = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const messagesDiv = document.getElementById("messages");
const charCount = document.getElementById("charCount");
const typingIndicator = document.getElementById("typingIndicator");

// Get or set username from localStorage
let username = localStorage.getItem('chatUsername');
if (!username) {
    username = prompt("Enter your name:") || "Anonymous";
    localStorage.setItem('chatUsername', username);
}

// Profanity filter words
const bannedWords = [
    'mc', 'madarchod', 'bhenchod', 'benchod', 'lund', 'lavda', 
    'chut', 'chutiya', 'lodu', 'bc', 'gand', 'aaichi', 'pussy', 'pucchi',
    'penis', 'pusssy', 'fuck','bhosda','bhadya','bhadkaho','puchya'
];

// Function to check for banned words (FIXED - was empty before)
function containsBannedWords(text) {
    const lowerText = text.toLowerCase();
    return bannedWords.some(word => lowerText.includes(word));
}

// Function to filter message (replace banned words with *)
function filterMessage(text) {
    let filteredText = text;
    bannedWords.forEach(word => {
        // Use word boundaries to match whole words only
        const regex = new RegExp(`\\b${word}\\b`, 'gi');
        filteredText = filteredText.replace(regex, '*'.repeat(word.length));
    });
    return filteredText;
}

// Update character count
messageInput.addEventListener('input', function() {
    charCount.textContent = this.value.length;
});

sendBtn.onclick = async () => {
    const text = messageInput.value.trim();
    const lines = text.split("\n");

    if (!text) return;
    if (lines.length > 500) {
        alert("Message exceeds 500 lines.");
        return;
    }

    // Check for banned words (THIS NOW WORKS)
    if (containsBannedWords(text)) {
        alert("Your message contains inappropriate words. Please remove them.");
        return;
    }

    await db.collection("messages").add({
        name: username,
        text: text, // No filtering needed since we blocked the message
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
    });

    messageInput.value = "";
    charCount.textContent = "0";
    messageInput.style.height = 'auto';
};

// Handle Enter key (but allow Shift+Enter for new line)
messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();

    }
});

function renderMessage(doc) {
    const data = doc.data();
    const msg = document.createElement("div");
    
    // Determine if this message is from current user
    const isCurrentUser = data.name === username;
    msg.className = `message ${isCurrentUser ? 'user-message' : 'other-message'}`;
    
    // Format timestamp
    const timeString = data.timestamp ? data.timestamp.toDate().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'Just now';
    
    // Format message content with code blocks
    let formattedText = data.text.replace(/\n/g, "<br>");
    
    // Simple code block formatting
    formattedText = formattedText.replace(/```([^`]+)```/g, '<div class="code-block"><pre><code>$1</code></pre></div>');
    
    msg.innerHTML = `
        <div class="message-header">
            <span class="sender-name">${data.name}</span>
            <span class="message-time">${timeString}</span>
        </div>
        <div class="message-content">${formattedText}</div>
    `;
    
    messagesDiv.appendChild(msg);
}

// 🔁 Real-time listener for latest 100 messages
let firstLoad = true;

db.collection("messages")
  .orderBy("timestamp", "asc")
  .limitToLast(100)
  .onSnapshot(snapshot => {
    if (firstLoad) {
      // First time, load all messages
      snapshot.docChanges().forEach(change => {
        if (change.type === "added") {
          renderMessage(change.doc);
        }
      });
      firstLoad = false;
    } else {
      // Subsequent updates, only add the new ones
      snapshot.docChanges().forEach(change => {
        if (change.type === "added") {
          renderMessage(change.doc);
        }
      });
    }
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
  });

// Auto-resize textarea
messageInput.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = (this.scrollHeight) + 'px';
});

// Focus on message input when page loads
window.addEventListener('load', () => {
    messageInput.focus();
});