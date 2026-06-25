
const html = `
<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>SSE Resume Demo</title>
  <style>
    body { font-family: sans-serif; max-width: 720px; margin: 40px auto; }
    textarea { width: 100%; height: 80px; }
    pre { min-height: 220px; padding: 16px; background: #f6f6f6; white-space: pre-wrap; }
  </style>
</head>
<body>
  <textarea id="q">刷新后为什么还能续上流式输出？</textarea>
  <br />
  <button id="ask">开始生成</button>
  <button id="clear">清空</button>

  <p id="meta"></p>
  <pre id="answer"></pre>

  <script>
    const q = document.querySelector("#q");
    const answer = document.querySelector("#answer");
    const meta = document.querySelector("#meta");

    let es = null;
    let messageId = localStorage.getItem("messageId");
    let cursor = Number(localStorage.getItem("cursor") || 0);

    answer.textContent = localStorage.getItem("answer") || "";

    function save() {
      if (messageId) localStorage.setItem("messageId", messageId);
      localStorage.setItem("cursor", String(cursor));
      localStorage.setItem("answer", answer.textContent);
      meta.textContent = messageId
        ? "messageId=" + messageId + " cursor=" + cursor
        : "尚未开始";
    }

    function connect() {
      if (!messageId) return;
      if (es) es.close();

      es = new EventSource("/stream?messageId=" + messageId + "&cursor=" + cursor);

      es.addEventListener("delta", (e) => {
        const data = JSON.parse(e.data);
        answer.textContent += data.delta;
        cursor = Number(e.lastEventId);
        save();
      });

      es.addEventListener("done", () => {
        meta.textContent += " done";
        es.close();
      });
    }

    document.querySelector("#ask").onclick = async () => {
      if (es) es.close();

      const res = await fetch("/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: q.value })
      });

      const data = await res.json();

      messageId = data.messageId;
      cursor = 0;
      answer.textContent = "";
      save();
      connect();
    };

    document.querySelector("#clear").onclick = () => {
      if (es) es.close();
      localStorage.clear();
      messageId = null;
      cursor = 0;
      answer.textContent = "";
      save();
    };

    save();
    connect();
  </script>
</body>
</html>
`;

module.exports = html