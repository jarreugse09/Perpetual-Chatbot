document.addEventListener("DOMContentLoaded", function () {
  const chatBox = document.getElementById("chat-box");
  const userInput = document.getElementById("user-input");
  const sendBtn = document.getElementById("send-btn");
  const clearChatBtn = document.querySelector(".clear-chat-btn");

  // --- Loaders and Savers ---
  function loadChatHistory() {
    const messages = JSON.parse(localStorage.getItem("chatHistory")) || [];
    messages.forEach((msg) =>
      appendMessage(msg.sender, msg.message, false, false)
    ); // Don't save or animate loaded messages
  }

  function saveMessage(sender, message) {
    const messages = JSON.parse(localStorage.getItem("chatHistory")) || [];
    messages.push({ sender, message });
    localStorage.setItem("chatHistory", JSON.stringify(messages));
  }

  function clearChat() {
    localStorage.removeItem("chatHistory");
    chatBox.innerHTML = "";
  }

  // --- Message and UI Appenders ---
  function appendMessage(sender, message, save = true, animate = true) {
    const messageDiv = document.createElement("div");
    messageDiv.classList.add("message", sender);

    const messageBubble = document.createElement("div");
    messageBubble.classList.add("message-bubble");

    // Add avatar for bot messages
    if (sender === "bot") {
      const avatar = document.createElement("img");
      avatar.src =
        "https://upload.wikimedia.org/wikipedia/en/2/2d/University_of_Perpetual_Help_System_DALTA_logo.png";
      avatar.alt = "Bot";
      avatar.classList.add("bot-avatar");
      messageDiv.appendChild(avatar);
    }

    // Use typing animation or set text directly
    if (sender === "bot" && animate) {
      typeText(messageBubble, message);
    } else {
      // Basic formatting for bold and newlines
      const formattedMessage = message
        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
        .replace(/\n/g, "<br>");
      messageBubble.innerHTML = formattedMessage;
    }

    messageDiv.appendChild(messageBubble);
    chatBox.appendChild(messageDiv);

    // Scroll to the bottom
    chatBox.scrollTop = chatBox.scrollHeight;

    if (save) {
      saveMessage(sender, message);
    }
  }

  function showTypingIndicator() {
    if (document.getElementById("typing-indicator")) return; // Don't add if already present

    const indicatorDiv = document.createElement("div");
    indicatorDiv.classList.add("message", "bot");
    indicatorDiv.id = "typing-indicator";

    const avatar = document.createElement("img");
    avatar.src =
      "https://upload.wikimedia.org/wikipedia/en/2/2d/University_of_Perpetual_Help_System_DALTA_logo.png";
    avatar.alt = "Bot";
    avatar.classList.add("bot-avatar");

    const bubble = document.createElement("div");
    bubble.classList.add("typing-indicator");
    bubble.innerHTML = "<span></span><span></span><span></span>";

    indicatorDiv.appendChild(avatar);
    indicatorDiv.appendChild(bubble);
    chatBox.appendChild(indicatorDiv);

    chatBox.scrollTop = chatBox.scrollHeight;
  }

  function hideTypingIndicator() {
    const typingIndicator = document.getElementById("typing-indicator");
    if (typingIndicator) {
      typingIndicator.remove();
    }
  }

  // --- Core Send Logic ---
  function sendMessage() {
    const message = userInput.value.trim();
    if (message === "") return;

    appendMessage("user", message);
    userInput.value = "";
    showTypingIndicator();

    fetch("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: message }),
    })
      .then((response) => {
        if (!response.ok) {
          if (response.status === 429) {
            throw new Error("API quota exhausted. Please try again later.");
          }
          throw new Error(`Server error: ${response.status}`);
        }
        return response.json();
      })
      .then((data) => {
        hideTypingIndicator();
        if (data.error) {
          appendMessage("bot", `Error: ${data.error}`);
        } else {
          let botResponse = data.response.trim();
          if (botResponse.startsWith("Response to:")) {
            botResponse = botResponse.replace("Response to:", "").trim();
          }
          appendMessage("bot", botResponse);
        }
      })
      .catch((error) => {
        hideTypingIndicator();
        console.error("Error:", error);
        appendMessage("bot", error.message);
      });
  }

  // --- Typewriter Effect ---
  function typeText(element, text, delay = 10) {
    const formattedText = text
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\n/g, "<br>");

    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = formattedText;

    let content = "";
    let i = 0;

    function type() {
      if (i < formattedText.length) {
        // Handle HTML tags
        if (formattedText[i] === "<") {
          const tagEnd = formattedText.indexOf(">", i);
          content += formattedText.substring(i, tagEnd + 1);
          i = tagEnd + 1;
        } else {
          content += formattedText[i];
          i++;
        }
        element.innerHTML = content;
        chatBox.scrollTop = chatBox.scrollHeight;
        setTimeout(type, delay);
      }
    }
    type();
  }

  // --- Event Listeners ---
  sendBtn.addEventListener("click", sendMessage);
  userInput.addEventListener("keypress", function (event) {
    if (event.key === "Enter") {
      event.preventDefault(); // Prevent default newline on Enter
      sendMessage();
    }
  });
  clearChatBtn.addEventListener("click", clearChat);

  // --- Initial Load ---
  loadChatHistory();
});
