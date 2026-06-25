const path = require("path");
const express = require("express");
const { randomUUID } = require("crypto");
const createText = require("./textStr");

const app = express();
const jobs = new Map();

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function sse(res, id, event, data) {
  res.write(`id: ${id}\n`);
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

function createJob(question) {
  const id = randomUUID();
  const text = createText(question);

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
  }, 200);

  return id;
}

app.post("/ask", (req, res) => {
  const { question } = req.body || {};
  const gameId = createJob(question || "");

  res.json({ gameId });
});

app.get("/stream", (req, res) => {
  const { gameId } = req.query;
  const cursor = Number(req.query.cursor || 0);
  const job = jobs.get(gameId);

  if (!job) {
    res.status(404).send("job not found");
    return;
  }

  res.set({
    "content-type": "text/event-stream; charset=utf-8",
    "cache-control": "no-cache",
    connection: "keep-alive",
  });
  res.flushHeaders?.();

  // Replay content generated while the browser was disconnected.
  for (const event of job.events.slice(cursor)) {
    sse(res, event.id, "delta", { delta: event.delta });
  }

  if (job.done) {
    sse(res, job.events.length, "done", { done: true });
    res.end();
    return;
  }

  // Subscribe this response to future generated content.
  job.clients.add(res);

  req.on("close", () => {
    job.clients.delete(res);
  });
});

app.use((req, res) => {
  res.status(404).send("not found");
});

app.listen(3000, () => {
  console.log("open http://localhost:3000");
});
