import { useState } from "react";
import api from "./api";
import "./App.css";

const suggestions = ["Help me plan my week", "Summarize a long message", "Give me ideas for a project"];

const App = () => {
  const [prompt, setPrompt] = useState("");
  const [response, setResponse] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const sendPrompt = async (event) => {
    event.preventDefault();
    const message = prompt.trim();
    if (!message || sending) return;

    setSending(true);
    setError("");
    setResponse("");
    try {
      const { data } = await api.post("/api/ai/prompt", { prompt: message });
      setResponse(data.response ?? data.answer ?? data.analysis ?? "No response was returned.");
    } catch (requestError) {
      setError(requestError.response?.data?.message ?? "Could not get a response. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="prompt-page">
      <div className="prompt-shell">
        <div className="eyebrow"><span className="status-dot" /> YOUR AI WORKSPACE</div>
        <h1>What can I help you with?</h1>
        <p className="intro">Write a prompt below and get a thoughtful response.</p>

        <form className="prompt-card" onSubmit={sendPrompt}>
          <label className="field-label" htmlFor="custom-prompt">Your prompt</label>
          <textarea
            id="custom-prompt"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="Ask a question or describe what you need..."
            rows={5}
            maxLength={4000}
            disabled={sending}
          />
          <div className="prompt-footer">
            <span className="character-count">{prompt.length}/4000</span>
            <button className="send-button" type="submit" disabled={!prompt.trim() || sending}>
              {sending ? "Sending…" : "Send"}
              {!sending && <span aria-hidden="true">↗</span>}
            </button>
          </div>
        </form>

        {!response && !error && !sending && (
          <div className="suggestions">
            <span className="suggestion-label">TRY ASKING</span>
            <div className="suggestion-list">
              {suggestions.map((suggestion) => (
                <button type="button" key={suggestion} onClick={() => setPrompt(suggestion)}>{suggestion}</button>
              ))}
            </div>
          </div>
        )}

        <section className="response-card" aria-live="polite" aria-busy={sending}>
          <div className="response-heading">
            <div className="response-icon" aria-hidden="true">✦</div>
            <div><h2>Response</h2><p>Your answer will appear here</p></div>
            {response && <span className="ready-badge">READY</span>}
            {sending && <span className="thinking-badge">THINKING</span>}
          </div>
          <div className={`response-body${response || error || sending ? " has-content" : ""}`}>
            {sending ? <p className="thinking-text">Putting together a response…</p> : null}
            {error ? <p className="error-text" role="alert">{error}</p> : null}
            {response ? <p className="answer-text">{response}</p> : null}
            {!response && !error && !sending ? <p className="empty-response">Send a prompt to see your response.</p> : null}
          </div>
        </section>
        <p className="privacy-note"><span aria-hidden="true">✳</span> Clear, helpful answers start with a good prompt.</p>
      </div>
    </main>
  );
};

export default App;
