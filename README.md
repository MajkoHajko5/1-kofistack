# Kofistack

**Kofistack** – a Hackathon‑style full‑stack application that lets users upload study material and receive AI‑generated summaries.  The project showcases a modern tech stack and a simple AI‑driven workflow.

---

## Tech Stack

- **Frontend**: React (hooks, TypeScript) – interactive UI for uploading files and displaying summaries.
- **Backend**: Java 17 + Spring Boot – REST API, authentication, and request handling.
- **Database**: PostgreSQL – stores users, uploaded materials and summary requests.
- **AI Model**: Integrated via OpenAI (or any compatible LLM) to generate concise summaries of the provided study material.
- **Containerisation**: Docker (optional) for easy local development and deployment.

---

## Project Overview

Kofistack allows a user to:
1. Register / log in.
2. Upload study material (PDF, DOCX, etc.).
3. Trigger a summarisation request – the backend forwards the content to the AI model.
4. View the generated summary once the request is processed.

The workflow is stored in the database with a `request_status` enum (`REQUESTED`, `PENDING`, `DONE`, `FAILED`).

---

## Prerequisites

- Java 17 JDK
- Maven (for the backend)
- Node.js ≥ 18 and npm (or Yarn) for the React frontend
- PostgreSQL server (default port 5432)
- An OpenAI (or compatible) API key set as `OPENAI_API_KEY` in the environment

---

## Authors

- **Marián Haburaj** <marian.haburaj@student.tuke.sk>
- **Marek Ihnát** <marek.ihnat.2@student.tuke.sk>
- **Júlia Chovanová** <julia.chovanova@student.tuke.sk>
- **Ondrej Bodnár** <ondrej.bodnar@student.tuke.sk>
