// For scripts/dev.mjs only, which adds it to the pages it serves: reloads the page when the
// server says a file has changed.
new EventSource('/__dev/events').onmessage = () => location.reload();
