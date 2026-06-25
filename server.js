const http = require("http");
const { randomUUID } = require("crypto");
const html = require("./htmlStr");

const jobs = new Map();

function sse(res, id, event, data) {
  res.write(`id: ${id}\n`);
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

function createJob(question) {
  const id = randomUUID();

  const text =
    `问题：${question}\n\n` +
    "这是一个 Node.js SSE 刷新续流 demo。\n" +
    "刷新页面后，浏览器会用保存的 messageId 和 cursor 重新连接。\n" +
    "服务端会补发 cursor 之后已经生成但浏览器没收到的内容，然后继续推送新内容。\n";

  const job = {
    events: [],
    clients: new Set(),
    done: false,
  };

  jobs.set(id, job);

  let i = 0;

  const timer = setInterval(() => {
    if (i >= text.length) {
      job.done = true;
      clearInterval(timer);

      for (const res of job.clients) {
        sse(res, job.events.length, "done", { done: true });
        res.end();
      }

      job.clients.clear();
      return;
    }

    const event = {
      id: job.events.length + 1,
      delta: text[i++],
    };

    job.events.push(event);

    for (const res of job.clients) {
      sse(res, event.id, "delta", { delta: event.delta });
    }
  }, 80);

  return id;
}


const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");

  if (req.method === "GET" && url.pathname === "/") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(html);
    return;
  }

  if (req.method === "POST" && url.pathname === "/ask") {
    let body = "";

    req.on("data", chunk => {
      body += chunk;
    });

    req.on("end", () => {
      const { question } = JSON.parse(body || "{}");
      const messageId = createJob(question || "");
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ messageId }));
    });

    return;
  }

  if (req.method === "GET" && url.pathname === "/stream") {
    const messageId = url.searchParams.get("messageId");
    const cursor = Number(url.searchParams.get("cursor") || 0);
    const job = jobs.get(messageId);

    if (!job) {
      res.writeHead(404);
      res.end("job not found");
      return;
    }

    res.writeHead(200, {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache",
      "connection": "keep-alive",
    });

    // 先补发断线期间漏掉的内容
    for (const event of job.events.slice(cursor)) {
      sse(res, event.id, "delta", { delta: event.delta });
    }

    if (job.done) {
      sse(res, job.events.length, "done", { done: true });
      res.end();
      return;
    }

    // 再订阅后续实时内容
    job.clients.add(res);

    req.on("close", () => {
      job.clients.delete(res);
    });

    return;
  }

  res.writeHead(404);
  res.end("not found");
});

server.listen(3000, () => {
  console.log("open http://localhost:3000");
});