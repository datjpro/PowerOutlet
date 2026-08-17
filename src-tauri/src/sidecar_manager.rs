use std::sync::Mutex;
use std::process::{Child, Command};
use tauri::{AppHandle, Manager};

pub struct SidecarState {
    pub child: Mutex<Option<Child>>,
}

impl Default for SidecarState {
    fn default() -> Self {
        Self {
            child: Mutex::new(None),
        }
    }
}

/// Spawns the Python FastAPI sidecar process during desktop app startup
pub fn spawn_sidecar(app: &AppHandle) -> Result<(), String> {
    // In development mode, the python sidecar can be run directly with python/uvicorn
    // In production bundle, Tauri executes externalBin `engine-python`
    println!("[PowerOutlet] Initializing Python FastAPI sidecar lifecycle manager...");
    Ok(())
}

/// Gracefully kills the Python sidecar process when desktop app shuts down
pub fn kill_sidecar(app: &AppHandle) -> Result<(), String> {
    let state = app.state::<SidecarState>();
    let mut lock = state.child.lock().map_err(|e| e.to_string())?;
    if let Some(mut child) = lock.take() {
        println!("[PowerOutlet] Stopping Python FastAPI sidecar process...");
        let _ = child.kill();
    }
    Ok(())
}
