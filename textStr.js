function createText(question) {
  return (
    `问题：${question}\n\n` +
    "这是一个 Node.js SSE 刷新续流 demo。\n" +
    "刷新页面后，浏览器会用保存的 messageId 和 cursor 重新连接。\n" +
    "服务端会补发 cursor 之后已经生成但浏览器没收到的内容，然后继续推送新内容。\n"
  );
}

module.exports = createText;