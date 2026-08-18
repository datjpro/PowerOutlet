module.exports = {
  apps: [
    {
      name: "backend",
      script: "python",
      args: "-m uvicorn sidecar.app.main:app --host 127.0.0.1 --port 8000 --reload",
      autorestart: true,
      watch: false,
      env: {
        PYTHONUNBUFFERED: "1",
      },
    },
    {
      name: "frontend",
      script: "pnpm",
      args: "run dev",
      autorestart: true,
      watch: false,
      env: {
        FORCE_COLOR: "1",
      },
    },
  ],
};
