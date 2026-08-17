"use client";

import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";

export default function Home() {
  const [greetMsg, setGreetMsg] = useState("");
  const [name, setName] = useState("");

  async function greet() {
    // Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
    try {
      setGreetMsg(await invoke("greet", { name }));
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <main className="container">
      <h1>Welcome to Next.js + Tauri!</h1>

      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          greet();
        }}
      >
        <input
          id="greet-input"
          onChange={(e) => setName(e.currentTarget.value)}
          placeholder="Enter a name..."
          value={name}
        />
        <button type="submit">Greet</button>
      </form>
      {greetMsg && <p style={{ marginTop: "1rem" }}>{greetMsg}</p>}
    </main>
  );
}
