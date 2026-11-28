# Self-hosted AI (optional)
1. Install Ollama (free): https://ollama.com
2. `ollama pull llama3.2:1b` (about 1.3 GB download; CPU is fine, 2 GB RAM free recommended)
3. In `.env.local`: `OLLAMA_URL=http://127.0.0.1:11434` and `OLLAMA_MODEL=llama3.2:1b` (change the model to use a bigger one)
4. The assistant page shows live status (GET /api/ai). If the model is down it says so and returns HTTP 503. No fake answers.

Safety: the system prompt forbids diagnosis and medication advice; emergency keywords (English and Arabic) short-circuit to a "contact a vet now" message without calling the model; every answer carries an "AI, not a veterinarian" note. The AI is a general education helper only.
Small models can be wrong. Treat answers as general information.
